import { loadReelAsset, loadReelCover, loadReelPreviewAsset, saveReelTimeline } from "@evetry/core/reel-storage";
import type { StoredReelTimeline } from "@evetry/core/projects";
import { inspectImage } from "./media-pool";

export async function prepareTimelineMedia(projectId: string, id: string, signal: AbortSignal) {
  signal.throwIfAborted();
  const original = await loadReelAsset(id);
  signal.throwIfAborted();
  if (!original) throw new Error("Media lokal tidak tersedia.");
  if (original.type.startsWith("image/")) {
    const cover = await loadReelCover(id) ?? (await inspectImage(original, true)).cover;
    signal.throwIfAborted();
    if (!cover) throw new Error("Thumbnail gambar gagal dibuat.");
    const result: StoredReelTimeline = {
      version: 1, duration: 1, thumbnails: [{ time: 0, blob: cover }], peaks: new Float32Array(),
    };
    if (!(await saveReelTimeline(projectId, id, result))) throw new Error("Media sudah dihapus.");
    return result;
  }
  const video = await loadReelPreviewAsset(id) ?? original;
  signal.throwIfAborted();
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
