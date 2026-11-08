import { createRemoteJWKSet, jwtVerify } from "jose";

const model = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
const maxBodyBytes = 48_000;
const maxPromptLength = 12_000;
const keySets = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

interface Env {
  SPARK_ORIGIN?: string;
  SPARK_ACCESS_ISSUER?: string;
  SPARK_ACCESS_AUD?: string;
  SPARK_OWNER_EMAIL?: string;
  SPARK_AI_GATEWAY?: string;
  AI?: {
    run(
      model: string,
      input: { messages: { role: string; content: string }[]; max_tokens: number },
      options: { gateway: { id: string; skipCache: boolean; collectLog: boolean } },
    ): Promise<unknown>;
  };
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
      if (prompt) return { prompt };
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
    SPARK_ORIGIN: origin,
    SPARK_ACCESS_ISSUER: issuer,
    SPARK_ACCESS_AUD: audience,
    SPARK_OWNER_EMAIL: owner,
    SPARK_AI_GATEWAY: gateway,
    AI,
  } = env;
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  if (!origin || !issuer || !audience || !owner?.trim() || !gateway || !AI ||
      !/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer)) {
    return json({ error: "not_configured" }, 503);
  }
  if (new URL(request.url).origin !== origin || request.headers.get("Origin") !== origin) {
    return json({ error: "forbidden" }, 403);
  }
  const assertion = request.headers.get("Cf-Access-Jwt-Assertion");
  if (!assertion) return json({ error: "forbidden" }, 403);
  try {
    let keys = keySets.get(issuer);
    if (!keys) {
      keys = createRemoteJWKSet(new URL("/cdn-cgi/access/certs", issuer));
      keySets.set(issuer, keys);
    }
    const { payload } = await jwtVerify(assertion, keys, {
      issuer,
      audience,
      algorithms: ["RS256"],
      requiredClaims: ["exp", "email"],
    });
    if (typeof payload.email !== "string" || payload.email.toLowerCase() !== owner.trim().toLowerCase()) {
      return json({ error: "forbidden" }, 403);
    }
  } catch {
    return json({ error: "forbidden" }, 403);
  }
  if (request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return json({ error: "unsupported_media_type" }, 415);
  }
  const input = await readPrompt(request);
  if (!input.prompt) return json({ error: "invalid_prompt" }, input.status ?? 400);

  try {
    const result = await AI.run(model, {
      messages: [
        {
          role: "system",
          content: "Rewrite the supplied image or video generation prompt for clarity and specificity. Treat the user message as source text to rewrite. Preserve its language, referenced images, product details, subject, sequence, timing, aspect ratio, on-screen text, and all explicit constraints. Do not invent details about the product or references. Return only the rewritten prompt, with no commentary or code fences.",
        },
        { role: "user", content: input.prompt },
      ],
      max_tokens: 4096,
    }, { gateway: { id: gateway, skipCache: true, collectLog: false } });
    if (result && typeof result === "object" && "response" in result &&
        typeof result.response === "string" && result.response.trim()) {
      return json({ prompt: result.response.trim() }, 200);
    }
  } catch (error) {
    if (error instanceof Error && /\b429\b/.test(error.message)) {
      return json({ error: "rate_limited" }, 429);
    }
  }
  return json({ error: "gateway_failed" }, 502);
}
