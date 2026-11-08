import { createRemoteJWKSet, jwtVerify } from "jose";

interface Env {
  LAB_AI_ORIGIN?: string;
  LAB_AI_ACCESS_KEY?: string;
  VAULT_ACCESS_ISSUER?: string;
  VAULT_ACCESS_AUD?: string;
  VAULT_OWNER_EMAIL?: string;
}

const keySets = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

function json(body: object, status: number) {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function onRequestPost({ request, env }: { request: Request; env: Env }) {
  const {
    LAB_AI_ORIGIN: origin = "https://lab.evetry.com",
    LAB_AI_ACCESS_KEY: accessKey,
    VAULT_ACCESS_ISSUER: issuer,
    VAULT_ACCESS_AUD: audience,
    VAULT_OWNER_EMAIL: owner,
  } = env;
  if (!origin || !accessKey || !/^[a-f0-9]{64}$/.test(accessKey) || !issuer ||
      !/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer) || !audience || !owner?.trim()) {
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
    if (typeof payload.email === "string" && payload.email.toLowerCase() === owner.trim().toLowerCase()) {
      return json({ accessKey }, 200);
    }
  } catch {
    // Invalid or unverifiable sessions cannot claim a key.
  }
  return json({ error: "forbidden" }, 403);
}
