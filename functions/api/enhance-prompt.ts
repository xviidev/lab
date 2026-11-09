const gatewayUrl = "https://ai.evetry.com/compat/chat/completions";
const model = "workers-ai/@cf/meta/llama-3.3-70b-instruct-fp8-fast";
const maxBodyBytes = 48_000;
const maxPromptLength = 12_000;
const instructions = {
  prompt: "Rewrite the supplied image or video generation prompt for clarity and specificity. Treat the user message as source text to rewrite. Preserve its language, referenced images, product details, subject, sequence, timing, aspect ratio, on-screen text, and all explicit constraints. Do not invent details about the product or references. Return only the rewritten prompt, with no commentary or code fences.",
  description: "Polish this product description for clarity. Retain its language and only the facts stated in the original. Do not invent sizes, materials, benefits, or claims.",
  notes: "Clarify these production notes. Preserve their language, creative intent, and every constraint. Do not add new requirements.",
  artwork: "Polish this artwork copy. Keep it concise, visually scannable, and in the same language. Preserve the meaning, brand names, and facts. Keep it on one line if the original is one line.",
  caption: "Polish this on-screen video text for readability. Keep it concise and in the same language. Preserve the meaning and facts.",
};
const accessKeyPattern = /^[a-f0-9]{64}$/;
const encoder = new TextEncoder();
const verificationMessage = encoder.encode("evetry-lab-ai");

interface Env {
  LAB_AI_ORIGIN?: string;
  LAB_AI_ACCESS_KEY?: string;
  CLOUDFLARE_API_TOKEN?: string;
  CF_AIG_TOKEN?: string;
}

async function verifyAccessKey(expected: string, provided: string) {
  const algorithm = { name: "HMAC", hash: "SHA-256" };
  const [expectedKey, providedKey] = await Promise.all([
    crypto.subtle.importKey("raw", encoder.encode(expected), algorithm, false, ["sign"]),
    crypto.subtle.importKey("raw", encoder.encode(provided), algorithm, false, ["verify"]),
  ]);
  const signature = await crypto.subtle.sign("HMAC", expectedKey, verificationMessage);
  return crypto.subtle.verify("HMAC", providedKey, signature, verificationMessage);
}

function json(body: object, status: number) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

async function readPrompt(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return { status: 400 };
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0;
  let text = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBodyBytes) {
        void reader.cancel().catch(() => {});
        return { status: 413 };
      }
      text += decoder.decode(value, { stream: true });
    }
    const body: unknown = JSON.parse(text + decoder.decode());
    if (body && typeof body === "object" && "prompt" in body && typeof body.prompt === "string") {
      const prompt = body.prompt.trim();
      if (prompt.length > maxPromptLength) return { status: 413 };
      const kind = "kind" in body ? body.kind : "prompt";
      const limit = "maxLength" in body ? body.maxLength : undefined;
      if (typeof kind !== "string" || !Object.hasOwn(instructions, kind) ||
          (limit !== undefined && (typeof limit !== "number" || !Number.isInteger(limit) || limit < 1 || limit > maxPromptLength))) {
        return { status: 400 };
      }
      if (prompt) return { prompt, kind: kind as keyof typeof instructions, limit };
    }
    return { status: 400 };
  } catch {
    return { status: 400 };
  } finally {
    reader.releaseLock();
  }
}

export async function onRequest({ request, env }: { request: Request; env: Env }) {
  const {
    LAB_AI_ORIGIN: origin = "https://lab.evetry.com",
    LAB_AI_ACCESS_KEY: accessKey,
    CLOUDFLARE_API_TOKEN: token,
  } = env;
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  if (!origin || !accessKey || !accessKeyPattern.test(accessKey) || !token) {
    return json({ error: "not_configured" }, 503);
  }
  if (new URL(request.url).origin !== origin || request.headers.get("Origin") !== origin) {
    return json({ error: "forbidden" }, 403);
  }
  const providedKey = request.headers.get("X-Lab-AI-Key");
  if (!providedKey || !accessKeyPattern.test(providedKey) || !(await verifyAccessKey(accessKey, providedKey))) {
    return json({ error: "invalid_access_key" }, 401);
  }
  if (request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return json({ error: "unsupported_media_type" }, 415);
  }
  const input = await readPrompt(request);
  if (!input.prompt) return json({ error: "invalid_prompt" }, input.status ?? 400);
  const instruction = input.kind === "prompt" ? instructions.prompt
    : `${instructions[input.kind]} Treat the user message as source text. Return only the revised text.${input.limit ? ` Use at most ${input.limit} characters.` : ""}`;

  try {
    const response = await fetch(gatewayUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        ...(env.CF_AIG_TOKEN && { "cf-aig-authorization": `Bearer ${env.CF_AIG_TOKEN}` }),
        "Content-Type": "application/json",
        "cf-aig-skip-cache": "true",
        "cf-aig-collect-log": "false",
      },
      // Workers supports manual redirects. Never forward credentials to a redirect target.
      redirect: "manual",
      signal: AbortSignal.timeout(50_000),
      body: JSON.stringify({
        model,
        messages: [
          {
            role: "system",
            content: instruction,
          },
          { role: "user", content: input.prompt },
        ],
        max_tokens: 4096,
      }),
    });
    if (response.status === 429) return json({ error: "rate_limited" }, 429);
    if (!response.ok) {
      console.warn("spark_ai_gateway_http", response.status, response.headers.get("cf-ray"));
      return json({ error: "gateway_http_failed" }, 502);
    }
    const result = (await response.json().catch(() => null)) as { choices?: { message?: { content?: unknown } }[] } | null;
    const suggestion = result?.choices?.[0]?.message?.content;
    if (typeof suggestion === "string" && suggestion.trim()) {
      const prompt = suggestion.trim();
      if (input.limit && prompt.length > input.limit) return json({ error: "suggestion_too_long" }, 422);
      return json({ prompt }, 200);
    }
    console.warn("spark_ai_gateway_empty", response.headers.get("cf-ray"));
    return json({ error: "gateway_empty_response" }, 502);
  } catch (error) {
    const timeout = error instanceof DOMException && error.name === "TimeoutError";
    console.warn(timeout ? "spark_ai_gateway_timeout" : "spark_ai_gateway_connection");
    return json({ error: timeout ? "gateway_timeout" : "gateway_connection_failed" }, timeout ? 504 : 502);
  }
}
