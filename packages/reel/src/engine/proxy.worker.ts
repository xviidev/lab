import { createPreviewProxy } from "./proxy-conversion";

// The worker is terminated on cancellation, releasing its decoder, encoder and buffers.
self.onmessage = async (event: MessageEvent<{ blob: Blob }>) => {
  try {
    const result = await createPreviewProxy(event.data.blob,
      (progress) => self.postMessage({ type: "progress", progress }));
    self.postMessage({ type: "done", result });
  } catch (error) {
    self.postMessage({ type: "error", message: error instanceof Error ? error.message : "Preview ringan gagal dibuat." });
  }
};
