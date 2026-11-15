import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { onRequest } from "../../functions/api/enhance-prompt";

const origin = "https://example.pages.dev";
const key = "a1".repeat(32);
const env = {
  LAB_AI_ORIGIN: origin,
  LAB_AI_ACCESS_KEY: key,
  CLOUDFLARE_API_TOKEN: "test-upstream-token",
};
const gateway = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();

beforeEach(() => {
  gateway.mockReset().mockImplementation(async () =>
    Response.json({ choices: [{ message: { content: "  Enhanced prompt  " } }] }),
  );
  vi.stubGlobal("fetch", gateway);
});
afterEach(() => vi.unstubAllGlobals());

function request(accessKey?: string, body = '{"prompt":"Source prompt"}', destination = origin, sender = origin) {
  const headers = new Headers({ Origin: sender, "Content-Type": "application/json" });
  if (accessKey) headers.set("X-Lab-AI-Key", accessKey);
  return new Request(`${destination}/api/enhance-prompt`, { method: "POST", headers, body });
}

describe("enhance prompt access", () => {
  it("fails closed if secrets are missing or the access key has an invalid format", async () => {
    for (const overrides of [
      { CLOUDFLARE_API_TOKEN: undefined },
      { LAB_AI_ACCESS_KEY: "short" },
    ]) {
      expect((await onRequest({ request: request(key), env: { ...env, ...overrides } })).status).toBe(503);
    }
    expect(gateway).not.toHaveBeenCalled();
  });

  it("rejects missing and incorrect keys before calling AI", async () => {
    for (const accessKey of [undefined, "short", "b2".repeat(32)]) {
      expect((await onRequest({ request: request(accessKey), env })).status).toBe(401);
    }
    expect(gateway).not.toHaveBeenCalled();
  });

  it("rejects another origin and preview hostname even with a valid key", async () => {
    const foreign = "https://preview.example.pages.dev";
    for (const input of [request(key, undefined, foreign), request(key, undefined, origin, foreign)]) {
      expect((await onRequest({ request: input, env })).status).toBe(403);
    }
    expect(gateway).not.toHaveBeenCalled();
  });

  it("rejects invalid and oversized prompts before inference", async () => {
    for (const [body, status] of [
      ["{", 400],
      ['{"prompt":" "}', 400],
      [JSON.stringify({ prompt: "a".repeat(12_001) }), 413],
      [JSON.stringify({ prompt: "😀".repeat(13_000) }), 413],
    ] as const) {
      expect((await onRequest({ request: request(key, body), env })).status).toBe(status);
    }
    expect(gateway).not.toHaveBeenCalled();
  });

  it("sends the text with the server token to the configured gateway", async () => {
    const response = await onRequest({ request: request(key), env });
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toEqual({ prompt: "Enhanced prompt" });
    expect(gateway).toHaveBeenCalledOnce();
    const [url, init] = gateway.mock.calls[0];
    expect(url).toBe("https://ai.evetry.com/compat/chat/completions");
    expect(init.redirect).toBe("manual");
    expect(init.headers).toEqual({
      Authorization: "Bearer test-upstream-token",
      "Content-Type": "application/json",
      "cf-aig-skip-cache": "true",
      "cf-aig-collect-log": "false",
    });
    expect(JSON.parse(String(init.body))).toEqual({
      model: "workers-ai/@cf/meta/llama-3.3-70b-instruct-fp8-fast",
      messages: [expect.objectContaining({ role: "system" }), { role: "user", content: "Source prompt" }],
      max_tokens: 4096,
    });
    expect(JSON.parse(String(init.body)).messages[0].content).not.toContain("Storyboard still");
  });

  it.each([
    ["Create ONE standalone photorealistic START FRAME for shot 2.", ""],
    ["Create ONE standalone photorealistic image for the END FRAME of shot 2 of 3.", "End frame: \n"],
  ])("renders product JSON as prose and preserves the reference rows for %s", async (opening, endRow) => {
    const references = `FRAME & REFERENCES\nStart frame: \n${endRow}Product:  (Please pay close attention to the product reference to prevent hallucinations)\nBackground: `;
    const retainedFacts = 'PRODUCT 1 ATTRIBUTES (JSON):\n{\n  "color": "grey",\n\n  "custom": {"values": [1, null]}\n}\n\nPRODUCT 2 ATTRIBUTES (JSON):\n{"dimensions":[2,3]}';
    const source = `${opening} Aspect ratio 9:16.\n\n${references}\n\n${retainedFacts}\n\nOriginal composition`;
    const content = JSON.stringify({
      product: "Preserve the grey finish.",
      storyboard: "Use panel FRAME 2 for angle, pose and crop.",
      background: "Match the reference inside the crop.",
      composition: "Keep the requested tilt.",
      photography: "Eye-level, 50mm, natural focus.",
      avoid: "Duplicates and distorted anatomy.",
    });
    gateway.mockResolvedValueOnce(Response.json({
      choices: [{ message: { content } }],
    }));

    const response = await onRequest({ request: request(key, JSON.stringify({ prompt: source })), env });
    expect(response.status).toBe(200);
    const { prompt } = await response.json();
    expect(prompt).toContain(`${opening} Aspect ratio 9:16.\n\n${references}\n\nREFERENCE PRIORITY & ANTI-HALLUCINATION RULES`);
    expect(prompt).toContain("Keep unsupported details and surfaces cropped or occluded. Preserve the grey finish.");
    expect(prompt).toContain("- Storyboard: Use panel FRAME 2 for angle, pose and crop.");
    expect(prompt).toContain("- Background and crop: Match the reference inside the crop.");
    expect(prompt).toContain("COMPOSITION & PHOTOGRAPHY\n- Composition: Keep the requested tilt.\n- Camera and optics: Eye-level, 50mm, natural focus.\n- Avoid: Duplicates and distorted anatomy.");
    expect(prompt).not.toContain("ATTRIBUTES (JSON)");
    expect(prompt).not.toContain('"custom"');
    expect(prompt).not.toContain('{"dimensions":[2,3]}');
    const [system, user] = JSON.parse(String(gateway.mock.calls[0][1].body)).messages;
    expect(user.content).toBe(source);
    expect(system.content).toContain("write a concise visual description using the supplied attributes");
    expect(system.content).toContain("no raw JSON, attribute blocks, or schema keys");
    expect(system.content).toContain("per-frame override");
  });

  it.each([
    "Standalone frame for shot 2. Use the reference.",
    JSON.stringify({ product: 'Use {"color":"grey"}', composition: "Keep the pose.", photography: "Eye level." }),
  ])("rejects storyboard rewrites that do not render as prose (%s)", async (content) => {
    const prompt = "Create ONE standalone photorealistic START FRAME for shot 2. Aspect ratio 9:16.\n\nFRAME & REFERENCES\nStart frame: \nProduct: \nBackground: \n\nOriginal composition";
    gateway.mockResolvedValueOnce(Response.json({
      choices: [{ message: { content } }],
    }));
    const response = await onRequest({ request: request(key, JSON.stringify({ prompt })), env });
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ error: "invalid_storyboard_suggestion" });
  });

  it.each([
    "Animate the supplied START FRAME as a single 6-second shot, aspect ratio 9:16. Begin exactly from this image.",
    "Animate the shot between the supplied START FRAME and END FRAME as a single 6-second transition, aspect ratio 9:16. Interpolate smoothly between the two images.",
    "Animate this single 6-second video shot, aspect ratio 9:16.",
  ])("uses product attributes as prose context for video enhancement (%s)", async (opening) => {
    const endRow = opening.includes("END FRAME") ? "End frame: Use the START FRAME of shot 2 as this shot's exact END FRAME.\n" : "";
    const references = `FRAME & REFERENCES\nStart frame: \n${endRow}Product: \nBackground: `;
    const source = `${opening}\n\n${references}\n\nPRODUCT 1 ATTRIBUTES (JSON):\n{"name":"Long catalog listing","variant":"Grey","finish":"matte frosted"}\n\nACTION & MOTION:\nMake a small tilt.\n\nCONTINUITY & FIDELITY:\nHold the framing and lighting.`;
    gateway.mockResolvedValueOnce(Response.json({
      choices: [{ message: { content: JSON.stringify({
        motion: "Tilt the product slightly without widening the crop.",
        continuity: "Preserve the grey matte frosted finish and existing light.",
      }) } }],
    }));
    const response = await onRequest({ request: request(key, JSON.stringify({ prompt: source })), env });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      prompt: `${opening}\n\n${references}\n\nACTION & MOTION:\nTilt the product slightly without widening the crop.\n\nCONTINUITY & FIDELITY:\nPreserve the grey matte frosted finish and existing light.`,
    });
    const [system, user] = JSON.parse(String(gateway.mock.calls[0][1].body)).messages;
    expect(user.content).toBe(source);
    expect(system.content).toContain("describe it directly in natural language");
    expect(system.content).toContain("Never output raw JSON, schema keys, attribute blocks or references to them");
  });

  it("rejects the dangling product JSON reference reported in an enhanced video prompt", async () => {
    const source = "Animate the supplied START FRAME as a single 6-second shot, aspect ratio 9:16.\n\nACTION & MOTION:\nTilt slightly.\n\nCONTINUITY & FIDELITY:\nKeep the product finish.";
    gateway.mockResolvedValueOnce(Response.json({
      choices: [{ message: { content: JSON.stringify({
        motion: "Tilt the product slightly.",
        continuity: "Preserve the product attributes detailed in the PRODUCT 1 ATTRIBUTES (JSON) section.",
      }) } }],
    }));
    const response = await onRequest({ request: request(key, JSON.stringify({ prompt: source })), env });
    expect(response.status).toBe(422);
    expect(await response.json()).toEqual({ error: "invalid_storyboard_suggestion" });
  });

  it("accepts a usable plain-text video rewrite without requiring a JSON envelope", async () => {
    const opening = "Animate the supplied START FRAME as a single 6-second shot, aspect ratio 9:16. Begin exactly from this image.";
    const references = "FRAME & REFERENCES\nStart frame: \nProduct: \nBackground: ";
    const prompt = `${opening}\n\n${references}\n\nACTION & MOTION:\nTilt slightly.\n\nCONTINUITY & FIDELITY:\nKeep the product finish.`;
    const body = "Make one small tilt, keeping the exterior face visible.\n\nPreserve the matte frosted finish and the supplied framing.";
    gateway.mockResolvedValueOnce(Response.json({
      choices: [{ message: { content: ["```text", opening, "", references, "", body, "```"].join("\n") } }],
    }));
    const response = await onRequest({
      request: request(key, JSON.stringify({ prompt, kind: "storyboard-video" })),
      env,
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ prompt: `${opening}\n\n${references}\n\n${body}` });
    expect(JSON.parse(String(gateway.mock.calls[0][1].body)).messages[0].content).toContain("plain-text prompt paragraphs");
  });

  it("uses video enhancement on an edited prompt without generated headings", async () => {
    const source = "Animate the provided START FRAME as a 6-second shot. Use the product described in the PRODUCT 1 ATTRIBUTES (JSON) section. Tilt slightly.";
    gateway.mockResolvedValueOnce(Response.json({
      choices: [{ message: { content: JSON.stringify({
        opening: "Animate the supplied START FRAME as a 6-second shot.",
        motion: "Tilt slightly.",
        continuity: "Preserve the product as seen in the START FRAME.",
      }) } }],
    }));
    const response = await onRequest({
      request: request(key, JSON.stringify({ prompt: source, kind: "storyboard-video" })),
      env,
    });
    expect(response.status).toBe(200);
    const { prompt } = await response.json();
    expect(prompt).toContain("Animate the supplied START FRAME as a 6-second shot.");
    expect(prompt).not.toContain("JSON");
  });

  it("keeps upstream errors private and reports rate limits", async () => {
    for (const [upstream, expected] of [[401, 502], [429, 429]]) {
      gateway.mockResolvedValueOnce(new Response(env.CLOUDFLARE_API_TOKEN, { status: upstream }));
      const response = await onRequest({ request: request(key), env });
      expect(response.status).toBe(expected);
      expect(await response.text()).not.toContain(env.CLOUDFLARE_API_TOKEN);
    }
  });

  it("rejects gateway redirects without sending credentials to their destination", async () => {
    gateway.mockResolvedValueOnce(Response.redirect("https://other.example/", 307));
    const response = await onRequest({ request: request(key), env });
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ error: "gateway_http_failed" });
    expect(gateway).toHaveBeenCalledOnce();
  });

  it("uses field-specific instructions and enforces the field length", async () => {
    const body = JSON.stringify({ prompt: "Kemeja katun biru", kind: "description", maxLength: 80 });
    const response = await onRequest({ request: request(key, body), env });
    expect(response.status).toBe(200);
    const [system, source] = JSON.parse(String(gateway.mock.calls[0][1].body)).messages;
    expect(system.content).toContain("product description");
    expect(system.content).toContain("at most 80 characters");
    expect(source.content).toBe("Kemeja katun biru");

    const invalidKind = JSON.stringify({ prompt: "Teks", kind: "__proto__" });
    expect((await onRequest({ request: request(key, invalidKind), env })).status).toBe(400);
    expect(gateway).toHaveBeenCalledOnce();

    const shortField = JSON.stringify({ prompt: "Teks", kind: "caption", maxLength: 5 });
    expect((await onRequest({ request: request(key, shortField), env })).status).toBe(422);
  });
});
