import { defaultDuration, durationHeader, isDuration } from "./duration.ts";

interface Statement {
  bind(...values: (string | number)[]): Statement;
  first<T>(): Promise<T | null>;
  run(): Promise<unknown>;
}

interface Env {
  DB?: {
    prepare(sql: string): Statement;
    batch(statements: Statement[]): Promise<unknown>;
  };
}

const maxBytes = 16_384;
const sharePrefix = "sender:";
const codePattern = /^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{3}$/;
const codeAlphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

function json(body: object, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

async function readText(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
  let bytes = 0;
  let text = "";
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) return text + decoder.decode();
      bytes += chunk.value.byteLength;
      if (bytes > maxBytes) {
        void reader.cancel().catch(() => {});
        return null;
      }
      text += decoder.decode(chunk.value, { stream: true });
    }
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

export async function onRequest({
  request,
  env,
}: {
  request: Request;
  env: Env;
}) {
  const db = env.DB;
  if (!db) return json({ error: "not_configured" }, 503);
  if (request.method !== "POST" && request.method !== "PUT") {
    return json({ error: "method_not_allowed" }, 405);
  }
  if (request.headers.get("Origin") !== new URL(request.url).origin) {
    return json({ error: "forbidden" }, 403);
  }

  const now = Date.now();
  const bucket = Math.floor(now / 60_000);
  const ip = request.headers.get("CF-Connecting-IP") ?? "local";
  try {
    const allowed = await db
      .prepare(
        "INSERT INTO text_share_limits (bucket, ip, attempts) VALUES (?, ?, 1) ON CONFLICT(bucket, ip) DO UPDATE SET attempts = attempts + 1 WHERE attempts < 10 RETURNING attempts",
      )
      .bind(bucket, request.method + ":" + ip)
      .first();
    if (!allowed) return json({ error: "rate_limited" }, 429);

    if (request.method === "PUT") {
      const authorization = request.headers.get("Authorization");
      const code = authorization?.startsWith("Bearer ")
        ? authorization.slice(7)
        : "";
      if (!codePattern.test(code)) return json({ error: "invalid_key" }, 400);
      // Only messages created by the sender-first flow can be opened with a short code.
      const entry = await db
        .prepare(
          "DELETE FROM text_share WHERE send_key = ? AND expires_at > ? AND receive_key LIKE ? RETURNING text",
        )
        .bind(code, now, sharePrefix + "%")
        .first<{ text: string }>();
      return entry ? json(entry) : json({ error: "session_closed" }, 404);
    }

    const duration = request.headers.get(durationHeader) ?? defaultDuration;
    if (!isDuration(duration)) return json({ error: "invalid_duration" }, 400);
    const text = await readText(request);
    if (!text?.trim()) return json({ error: "invalid_text" }, 400);
    await db.batch([
      db.prepare("DELETE FROM text_share WHERE expires_at <= ?").bind(now),
      db.prepare("DELETE FROM text_share_limits WHERE bucket < ?").bind(bucket),
    ]);
    const id = sharePrefix + crypto.randomUUID();
    for (let attempt = 0; attempt < 5; attempt++) {
      const code = Array.from(
        crypto.getRandomValues(new Uint8Array(3)),
        (byte) => codeAlphabet[byte % codeAlphabet.length],
      ).join("");
      const expiresAt = Date.now() + Number(duration) * 60_000;
      const inserted = await db
        .prepare(
          "INSERT INTO text_share (receive_key, send_key, expires_at, text) VALUES (?, ?, ?, ?) ON CONFLICT(send_key) DO NOTHING RETURNING send_key",
        )
        .bind(id, code, expiresAt, text)
        .first();
      if (inserted) return json({ code, expiresAt }, 201);
    }
    return json({ error: "unavailable" }, 503);
  } catch {
    return json({ error: "unavailable" }, 503);
  }
}
