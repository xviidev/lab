const gatewayUrl = "https://ai.evetry.com/compat/chat/completions";
const model = "workers-ai/@cf/meta/llama-3.3-70b-instruct-fp8-fast";
const maxBodyBytes = 48_000;
const maxPromptLength = 12_000;
const storyboardFrameInstructions = [
  "Rewrite the supplied Storyboard still instructions in their original language. The application preserves the original opening and FRAME & REFERENCES. Do not output those blocks. Use the supplied product JSON only as source data; the final prompt must describe the relevant details in natural language, with no raw JSON, attribute blocks, or schema keys.",
  "Return one JSON object with exactly these string fields: product, storyboard, background, composition, photography, avoid. Use plain text in each field, without headings or bullets. Return no commentary.",
  "product: For each visible product, identify the selected variant and write a concise visual description using the supplied attributes relevant to the requested view. Preserve concrete geometry, color, construction, finish and markings where relevant. Omit unrelated variants and claims. Product data is context, not visual proof. You cannot inspect the photos. Never invent attributes or require a view that would reveal unseen parts.",
  "storyboard: State the source panel number and its role in camera angle, pose and crop where specified. Preserve any explicit styling exception. For an end frame, retain its specified start-frame continuity. Use an empty string when no such reference is requested.",
  "background: Identify the specified background reference or per-frame override. Preserve in-crop layout, lighting, visible scale and contact shadows. Do not widen the shot to show more environment. Use an empty string when no background direction is supplied.",
  "composition: Keep the requested pose, framing, product presentation, quantity, visibility, identity, wardrobe and added copy, including any position or style constraints. Preserve explicit exceptions or limits. photography: Keep camera angle, lens, style, lighting and focus together. avoid: Keep the supplied negative constraints in a compact line, or use an empty string if none are supplied.",
  "Keep each rule in one place. Preserve all explicit scene constraints and never invent product facts or references. Apply the same structure to every product category.",
].join("\n");
const storyboardVideoInstructions = [
  "Rewrite the Storyboard video instructions as a short, standalone animation prompt in the original language. The application preserves any FRAME & REFERENCES rows. Do not output those rows.",
  "Return only plain-text prompt paragraphs, without code fences. Put concrete movement, its order, and its camera or crop limits first. Follow with essential fidelity, scene continuity, physical contact, and text or cut constraints.",
  "Use the supplied product attributes only as source data. When an attribute matters to the animation or must remain visually stable, describe it directly in natural language. Omit long listing titles, unrelated variants and claims. Never output raw JSON, schema keys, attribute blocks or references to them. Refer only to images specified by the source.",
  "Preserve the requested start and end states, action, camera behavior, reference roles and all explicit constraints. Treat the specified keyframes as visual anchors when keyframes are enabled. Do not invent new movement, product features, or missing references. Merge repetitions.",
].join("\n");
const instructions = {
  prompt: "Rewrite the supplied image or video generation prompt for clarity and specificity. Treat the user message as source text to rewrite. Preserve its language, referenced images, product details, subject, sequence, timing, aspect ratio, on-screen text, and all explicit constraints. Do not invent details about the product or references. Return only the rewritten prompt, with no commentary or code fences.",
  "storyboard-video": storyboardVideoInstructions,
  description: "Polish this product description for clarity. Retain its language and only the facts stated in the original. Do not invent sizes, materials, benefits, or claims.",
  notes: "Clarify these production notes. Preserve their language, creative intent, and every constraint. Do not add new requirements.",
  artwork: "Polish this artwork copy. Keep it concise, visually scannable, and in the same language. Preserve the meaning, brand names, and facts. Keep it on one line if the original is one line.",
  caption: "Polish this on-screen video text for readability. Keep it concise and in the same language. Preserve the meaning and facts.",
};
const storyboardFrame = /^Create ONE standalone photorealistic[^\r\n]*\b(?:START|END) FRAME\b[^\r\n]*\bshot\s+\d+\b[^\r\n]*/im;
const storyboardVideo = /^Animate (?:the (?:supplied START FRAME|shot between the supplied START FRAME and END FRAME)|this single)[^\r\n]*/i;
const frameReferences = /^FRAME & REFERENCES[ \t]*\r?\nStart frame:[^\r\n]*(?:\r?\nEnd frame:[^\r\n]*)?\r?\nProduct:[^\r\n]*(?:\r?\nModel:[^\r\n]*)?\r?\nBackground:[^\r\n]*/m;
const productDataReference = /\bJSON\b|\{\s*"[^"]+"\s*:/i;

function readStoryboardSections(suggestion: string) {
  let sections: unknown;
  try {
    sections = JSON.parse(suggestion.trim().replace(/^```(?:json)?\s*|\s*```$/gi, ""));
  } catch {
    return;
  }
  if (!sections || typeof sections !== "object") return;
  const fields = sections as Record<string, unknown>;
  if (Object.values(fields).some((field) =>
    typeof field === "string" && productDataReference.test(field)
  )) return;
  return (key: string) => typeof fields[key] === "string" ? fields[key].trim().replace(/\s+/g, " ") : "";
}

function renderStoryboardSuggestion(suggestion: string, source: string, references: string) {
  const read = readStoryboardSections(suggestion);
  if (!read) return;
  const composition = read("composition");
  const photography = read("photography");
  const product = read("product");
  if (!composition || !photography || (!product && /^PRODUCT \d+ ATTRIBUTES \(JSON\):/m.test(source))) return;
  const storyboard = read("storyboard");
  const background = read("background");
  const avoid = read("avoid");
  const opening = source.match(storyboardFrame)?.[0];
  return [
    opening,
    references,
    [
      "REFERENCE PRIORITY & ANTI-HALLUCINATION RULES",
      `- Product fidelity: Use the product photos as the visual authority. Keep unsupported details and surfaces cropped or occluded.${product ? ` ${product}` : ""}`,
      storyboard && `- Storyboard: ${storyboard}`,
      background && `- Background and crop: ${background}`,
    ].filter(Boolean).join("\n"),
    [
      "COMPOSITION & PHOTOGRAPHY",
      `- Composition: ${composition}`,
      `- Camera and optics: ${photography}`,
      avoid && `- Avoid: ${avoid}`,
    ].filter(Boolean).join("\n"),
  ].filter(Boolean).join("\n\n");
}

function renderStoryboardVideoSuggestion(suggestion: string, sourceOpening?: string, references?: string) {
  const text = suggestion.trim().replace(/^```(?:text|plaintext|json)?[ \t]*\r?\n|\r?\n```$/gi, "").trim();
  if (/^[{\[]/.test(text)) {
    const read = readStoryboardSections(text);
    const opening = sourceOpening ?? read?.("opening");
    const motion = read?.("motion");
    const continuity = read?.("continuity");
    if (!opening || !motion || !continuity) return;
    return [opening, references, `ACTION & MOTION:\n${motion}`, `CONTINUITY & FIDELITY:\n${continuity}`]
      .filter(Boolean).join("\n\n");
  }
  const bodyWithoutReferences = text.replace(frameReferences, "").trim();
  const body = sourceOpening && bodyWithoutReferences.startsWith(sourceOpening)
    ? bodyWithoutReferences.slice(sourceOpening.length).trim()
    : bodyWithoutReferences;
  if (!body || productDataReference.test(body)) return;
  return [sourceOpening, references, body].filter(Boolean).join("\n\n");
}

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
  const sourceReferences = input.prompt.match(frameReferences)?.[0];
  const isStoryboardFrame = input.kind === "prompt" && Boolean(sourceReferences) && storyboardFrame.test(input.prompt);
  const videoOpening = (input.kind === "prompt" || input.kind === "storyboard-video") && /^ACTION & MOTION:/m.test(input.prompt) &&
    /^CONTINUITY & FIDELITY:/m.test(input.prompt) ? input.prompt.match(storyboardVideo)?.[0] : undefined;
  const isStoryboardVideo = input.kind === "storyboard-video" || Boolean(videoOpening);
  const videoInstruction = videoOpening
    ? "The application will restore the opening line. Do not repeat its timing, aspect ratio or keyframe setup."
    : "Start with the supplied duration, aspect ratio and keyframe setup if specified.";
  const instruction = isStoryboardVideo ? `${storyboardVideoInstructions}\n${videoInstruction}` : input.kind === "prompt"
    ? isStoryboardFrame ? storyboardFrameInstructions : instructions.prompt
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
      const prompt = isStoryboardFrame && sourceReferences
        ? renderStoryboardSuggestion(suggestion, input.prompt, sourceReferences)
        : isStoryboardVideo ? renderStoryboardVideoSuggestion(suggestion, videoOpening, sourceReferences) : suggestion.trim();
      if (!prompt) return json({ error: "invalid_storyboard_suggestion" }, isStoryboardVideo ? 422 : 502);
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
