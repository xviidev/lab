import { createRemoteJWKSet, jwtVerify } from "jose";

interface Env {
  LAB_AI_ORIGIN?: string;
  LAB_AI_ACCESS_KEY?: string;
}

const issuer = "https://evetry.cloudflareaccess.com";
const audience = "fd4c85ab36d75a79b7a54ad227e3521a37c974ac24c9c7e12520ff4764a1c52a";
const keys = createRemoteJWKSet(new URL("/cdn-cgi/access/certs", issuer));

function json(body: object, status: number) {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function onRequestPost({ request, env }: { request: Request; env: Env }) {
  const {
    LAB_AI_ORIGIN: origin = "https://lab.evetry.com",
    LAB_AI_ACCESS_KEY: accessKey,
  } = env;
  if (!origin || !accessKey || !/^[a-f0-9]{64}$/.test(accessKey)) {
    return json({ error: "not_configured" }, 503);
  }
  if (new URL(request.url).origin !== origin || request.headers.get("Origin") !== origin) {
    return json({ error: "forbidden" }, 403);
  }
  const assertion = request.headers.get("Cf-Access-Jwt-Assertion");
  if (!assertion) return json({ error: "forbidden" }, 403);

  try {
    const { payload } = await jwtVerify(assertion, keys, {
      issuer,
      audience,
      algorithms: ["RS256"],
      requiredClaims: ["exp", "email", "type"],
    });
    if (payload.type === "app" && typeof payload.email === "string" && payload.email.trim()) {
      return json({ accessKey }, 200);
    }
  } catch {
    // Invalid or unverifiable sessions cannot claim a key.
  }
  return json({ error: "forbidden" }, 403);
}
