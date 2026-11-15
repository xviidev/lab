import type { AiTextRequest } from "@evetry/ui/components/ai-text-suggestion";
import { clearLabAiKey, readLabAiKey } from "./projects";

export const requestAiText: AiTextRequest = async ({ text, kind, maxLength }, signal) => {
  const accessKey = await readLabAiKey();
  signal.throwIfAborted();
  if (!accessKey || !/^[a-f0-9]{64}$/.test(accessKey)) return { needsVault: true };
  const response = await fetch("/api/enhance-prompt", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Lab-AI-Key": accessKey },
    body: JSON.stringify(kind === "prompt" ? { prompt: text } : { prompt: text, kind, maxLength }),
    redirect: "manual",
    signal: AbortSignal.any([signal, AbortSignal.timeout(60_000)]),
  });
  signal.throwIfAborted();
  if (response.status === 401) {
    await clearLabAiKey(accessKey).catch(() => {});
    return { needsVault: true };
  }
  if (response.status === 413) return { error: "Teks terlalu panjang untuk AI." };
  if (response.status === 429) return { error: "Batas penggunaan AI tercapai. Coba lagi nanti." };
  if ([403, 404, 405, 503].includes(response.status) ||
      (response.ok && !response.headers.get("content-type")?.includes("application/json"))) {
    return { error: "Fitur AI belum tersedia." };
  }
  if (response.status === 422) {
    const result = await response.json().catch(() => null);
    return {
      error: result?.error === "invalid_storyboard_suggestion"
        ? "Usulan AI belum menjadi prompt video yang bisa dipakai. Coba lagi."
        : "Usulan AI terlalu panjang. Coba lagi.",
    };
  }
  if (!response.ok) throw new Error("AI request failed");
  const result: unknown = await response.json();
  if (!result || typeof result !== "object" || !("prompt" in result) ||
      typeof result.prompt !== "string" || !result.prompt.trim()) {
    throw new Error("Invalid AI suggestion");
  }
  if (result.prompt.length > (maxLength ?? 200_000)) {
    return { error: "Usulan AI terlalu panjang. Coba lagi." };
  }
  return { suggestion: result.prompt };
};
