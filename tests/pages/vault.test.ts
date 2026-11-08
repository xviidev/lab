import { exportJWK, generateKeyPair, SignJWT } from "jose";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { onRequestPost } from "../../functions/vault";

const origin = "https://example.pages.dev";
const issuer = "https://example.cloudflareaccess.com";
const env = {
  LAB_AI_ORIGIN: origin,
  LAB_AI_ACCESS_KEY: "a1".repeat(32),
  VAULT_ACCESS_ISSUER: issuer,
  VAULT_ACCESS_AUD: "vault-audience",
  VAULT_OWNER_EMAIL: "owner@example.com",
};
let privateKey: CryptoKey;

beforeAll(async () => {
  const keys = await generateKeyPair("RS256");
  privateKey = keys.privateKey;
  const publicKey = await exportJWK(keys.publicKey);
  vi.stubGlobal("fetch", async (url: URL) => {
    expect(String(url)).toBe(`${issuer}/cdn-cgi/access/certs`);
    return Response.json({ keys: [{ ...publicKey, kid: "test", alg: "RS256" }] });
  });
});
afterAll(() => vi.unstubAllGlobals());

function assertion(email = env.VAULT_OWNER_EMAIL, audience = env.VAULT_ACCESS_AUD, expiration = "5m", key = privateKey) {
  return new SignJWT({ email })
    .setProtectedHeader({ alg: "RS256", kid: "test" })
    .setIssuer(issuer)
    .setAudience(audience)
    .setExpirationTime(expiration)
    .sign(key);
}

function request(token?: string, sender = origin) {
  const headers = new Headers({ Origin: sender });
  if (token) headers.set("Cf-Access-Jwt-Assertion", token);
  return new Request(`${origin}/vault`, { method: "POST", headers });
}

it("issues only the Lab key to the verified owner without caching", async () => {
  const response = await onRequestPost({ request: request(await assertion()), env });
  expect(response.status).toBe(200);
  expect(response.headers.get("Cache-Control")).toBe("private, no-store");
  expect(await response.json()).toEqual({ accessKey: env.LAB_AI_ACCESS_KEY });
});

it("denies missing, expired, forged, wrong-audience and non-owner tokens", async () => {
  const forgedKey = (await generateKeyPair("RS256")).privateKey;
  for (const token of [
    undefined,
    await assertion(undefined, undefined, "1m ago"),
    await assertion(undefined, undefined, undefined, forgedKey),
    await assertion(undefined, "wrong-audience"),
    await assertion("visitor@example.com"),
  ]) {
    const response = await onRequestPost({ request: request(token), env });
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "forbidden" });
  }
});

it("fails closed for missing settings or cross-origin requests", async () => {
  const token = await assertion();
  expect((await onRequestPost({ request: request(token), env: { ...env, VAULT_ACCESS_AUD: undefined } })).status).toBe(503);
  expect((await onRequestPost({ request: request(token, "https://other.example"), env })).status).toBe(403);
});
