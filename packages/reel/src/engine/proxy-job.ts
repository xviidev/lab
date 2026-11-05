import { loadReelAsset, saveReelPreview } from "@evetry/core/reel-storage";
import type { StoredReelPreview } from "@evetry/core/projects";

export async function preparePreviewProxy(
  projectId: string, assetId: string, signal: AbortSignal,
  progress: (value: number) => void,
) {
  signal.throwIfAborted();
  const blob = await loadReelAsset(assetId);
  signal.throwIfAborted();
  if (!blob) throw new Error("Media lokal tidak tersedia.");
  const result = await new Promise<StoredReelPreview>((resolve, reject) => {
    const worker = new Worker(new URL("./proxy.worker.ts", import.meta.url), { type: "module" });
    const cleanup = () => { signal.removeEventListener("abort", abort); worker.terminate(); };
    const abort = () => { cleanup(); reject(new DOMException("Preview ringan dibatalkan.", "AbortError")); };
    signal.addEventListener("abort", abort, { once: true });
    worker.onerror = () => { cleanup(); reject(new Error("Preview ringan gagal dibuat di browser ini.")); };
    worker.onmessage = (event: MessageEvent<
      { type: "progress"; progress: number } | { type: "done"; result: StoredReelPreview } |
      { type: "error"; message: string }
    >) => {
      if (event.data.type === "progress") progress(event.data.progress);
      else if (event.data.type === "done") { cleanup(); resolve(event.data.result); }
      else { cleanup(); reject(new Error(event.data.message)); }
    };
    worker.postMessage({ blob });
  });
  signal.throwIfAborted();
  if (!(await saveReelPreview(projectId, assetId, result)))
    throw new Error("Media sudah dihapus dari perangkat.");
  signal.throwIfAborted();
  return result;
}
