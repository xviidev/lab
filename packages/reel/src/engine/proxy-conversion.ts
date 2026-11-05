import {
  Input, ALL_FORMATS, BlobSource, Output, BufferTarget,
  Mp4OutputFormat, WebMOutputFormat, Conversion, canEncodeVideo, QUALITY_LOW,
} from "mediabunny";
import { probeCodecSupport } from "./codec-support";

export const PROXY_MAX_DIMENSION = 960;

export function proxyDimensions(width: number, height: number) {
  const scale = Math.min(1, PROXY_MAX_DIMENSION / Math.max(width, height));
  return {
    width: Math.max(2, Math.round(width * scale / 2) * 2),
    height: Math.max(2, Math.round(height * scale / 2) * 2),
  };
}

/** Runs in a dedicated worker. Audio always comes from the original input. */
export async function createPreviewProxy(blob: Blob, progress: (value: number) => void) {
  const input = new Input({ formats: ALL_FORMATS, source: new BlobSource(blob) });
  let output: Output | undefined;
  try {
    const track = await input.getPrimaryVideoTrack();
    if (!track || !(await track.canDecode())) throw new Error("Video sumber tidak dapat dibaca.");
    const dimensions = proxyDimensions(track.displayWidth, track.displayHeight);
    const alpha = await track.canBeTransparent();
    const options = { ...dimensions, frameRate: 30, quality: QUALITY_LOW };
    const mp4 = !alpha && await probeCodecSupport(() => canEncodeVideo("avc", options));
    if (!mp4 && !(await probeCodecSupport(() => canEncodeVideo("vp9", { ...options, alpha: alpha ? "keep" : "discard" }))))
      throw new Error("Browser tidak mendukung pembuatan preview ringan untuk video ini.");
    const target = new BufferTarget();
    output = new Output({ target, format: mp4 ? new Mp4OutputFormat() : new WebMOutputFormat() });
    const conversion = await Conversion.init({
      input, output,
      // Preserve source time, including an initial positive presentation timestamp.
      trim: { start: 0 },
      video: (candidate) => candidate !== track ? { discard: true } : {
        ...options, fit: "contain", codec: mp4 ? "avc" : "vp9",
        alpha: alpha ? "keep" : "discard", keyFrameInterval: 0.25,
        forceTranscode: true, allowTransformationMetadata: false,
      },
      audio: { discard: true },
    });
    if (!conversion.isValid) throw new Error("Preview ringan tidak dapat dibuat untuk codec ini.");
    let last = -1;
    conversion.onProgress = (value) => {
      const percent = Math.floor(value * 100);
      if (percent !== last) { last = percent; progress(percent); }
    };
    await conversion.execute();
    if (!target.buffer?.byteLength) throw new Error("Preview ringan kosong.");
    return { version: 1 as const, ...dimensions,
      blob: new Blob([target.buffer], { type: mp4 ? "video/mp4" : "video/webm" }) };
  } finally {
    if (output && output.state !== "finalized") await output.cancel().catch(() => {});
    input.dispose();
  }
}
