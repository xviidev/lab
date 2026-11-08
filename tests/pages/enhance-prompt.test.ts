import { exportJWK, generateKeyPair, SignJWT } from "jose";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { onRequest } from "../../functions/api/enhance-prompt";

const origin = "https://example.pages.dev";
const issuer = "https://example.cloudflareaccess.com";
const email = "owner@example.com";
const run = vi.fn(async () => ({ response: "  Enhanced prompt  " }));
const env = {
  SPARK_ORIGIN: origin,
  SPARK_ACCESS_ISSUER: issuer,
  SPARK_ACCESS_AUD: "spark-audience",
  SPARK_OWNER_EMAIL: email,
  SPARK_AI_GATEWAY: "spark",
  AI: { run },
};
let key: CryptoKey;

beforeAll(async () => {
  const pair = await generateKeyPair("RS256");
  key = pair.privateKey;
  const jwk = await exportJWK(pair.publicKey);
  vi.stubGlobal("fetch", vi.fn(async (url: URL) => {
    expect(String(url)).toBe(`${issuer}/cdn-cgi/access/certs`);
    return Response.json({ keys: [{ ...jwk, kid: "test", alg: "RS256" }] });
  }));
});

beforeEach(() => run.mockClear());
afterAll(() => vi.unstubAllGlobals());

function token({ owner = email, audience = env.SPARK_ACCESS_AUD, expiration = "5m", signingKey = key } = {}) {
  return new SignJWT({ email: owner })
    .setProtectedHeader({ alg: "RS256", kid: "test" })
    .setIssuer(issuer)
    .setAudience(audience)
    .setExpirationTime(expiration)
    .sign(signingKey);
}

function request(assertion?: string, body = '{"prompt":"Source prompt"}', destination = origin, sender = origin) {
  const headers = new Headers({ Origin: sender, "Content-Type": "application/json" });
  if (assertion) headers.set("Cf-Access-Jwt-Assertion", assertion);
  return new Request(`${destination}/api/enhance-prompt`, { method: "POST", headers, body });
}

describe("enhance prompt access", () => {
  it("fails closed if Access is not configured", async () => {
    const response = await onRequest({ request: request(), env: { ...env, SPARK_ACCESS_AUD: undefined } });
    expect(response.status).toBe(503);
    expect(run).not.toHaveBeenCalled();
  });

  it("rejects missing, forged, expired, wrong-audience and other-user assertions", async () => {
    const forgedKey = (await generateKeyPair("RS256")).privateKey;
    for (const assertion of [
      undefined,
      await token({ signingKey: forgedKey }),
      await token({ expiration: "1m ago" }),
      await token({ audience: "other-application" }),
      await token({ owner: "other@example.com" }),
    ]) {
      expect((await onRequest({ request: request(assertion), env })).status).toBe(403);
    }
    expect(run).not.toHaveBeenCalled();
  });

  it("rejects another origin and preview hostname even with a valid token", async () => {
    const assertion = await token();
    const foreign = "https://preview.example.pages.dev";
    for (const input of [request(assertion, undefined, foreign), request(assertion, undefined, origin, foreign)]) {
      expect((await onRequest({ request: input, env })).status).toBe(403);
    }
    expect(run).not.toHaveBeenCalled();
  });

  it("rejects invalid and oversized prompts before inference", async () => {
    const assertion = await token();
    for (const [body, status] of [
      ["{", 400],
      ['{"prompt":" "}', 400],
      [JSON.stringify({ prompt: "a".repeat(12_001) }), 413],
      [JSON.stringify({ prompt: "😀".repeat(13_000) }), 413],
    ] as const) {
      expect((await onRequest({ request: request(assertion, body), env })).status).toBe(status);
    }
    expect(run).not.toHaveBeenCalled();
  });

  it("sends the owner's prompt to the configured gateway with logging and cache disabled", async () => {
    const response = await onRequest({ request: request(await token()), env });
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toEqual({ prompt: "Enhanced prompt" });
    expect(run).toHaveBeenCalledExactlyOnceWith(
      "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
      { messages: [expect.objectContaining({ role: "system" }), { role: "user", content: "Source prompt" }], max_tokens: 4096 },
      { gateway: { id: "spark", skipCache: true, collectLog: false } },
    );
  });
});
