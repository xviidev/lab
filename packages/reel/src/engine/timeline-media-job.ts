import { loadReelAsset, loadReelPreviewAsset, saveReelTimeline } from "@evetry/core/reel-storage";
import type { StoredReelTimeline } from "@evetry/core/projects";

export async function prepareTimelineMedia(projectId: string, id: string, signal: AbortSignal) {
  signal.throwIfAborted();
  const [original, video] = await Promise.all([loadReelAsset(id), loadReelPreviewAsset(id)]);
  signal.throwIfAborted();
  if (!original || !video) throw new Error("Media lokal tidak tersedia.");
  const result = await new Promise<StoredReelTimeline>((resolve, reject) => {
    const worker = new Worker(new URL("./timeline-media.worker.ts", import.meta.url), { type: "module" });
    const cleanup = () => { signal.removeEventListener("abort", abort); worker.terminate(); };
    const abort = () => { cleanup(); reject(new DOMException("Dibatalkan", "AbortError")); };
    signal.addEventListener("abort", abort, { once: true });
    worker.onerror = () => { cleanup(); reject(new Error("Tampilan media gagal dibuat di browser ini.")); };
    worker.onmessage = (event: MessageEvent<{ type: "done"; result: StoredReelTimeline } | { type: "error"; message: string }>) => {
      cleanup();
      if (event.data.type === "done") resolve(event.data.result);
      else reject(new Error(event.data.message));
    };
    worker.postMessage({ original, video });
  });
  signal.throwIfAborted();
  if (!(await saveReelTimeline(projectId, id, result))) throw new Error("Media sudah dihapus.");
  return result;
}
