import {
  Output,
  Mp4OutputFormat,
  WebMOutputFormat,
  BufferTarget,
  CanvasSource,
  AudioBufferSource,
  Quality,
  QUALITY_HIGH,
} from "mediabunny";
import {
  reelProjectSchema,
  timelineDuration,
  type ReelProject,
} from "@evetry/core/reel-document";
import { MediaPool } from "../engine/media-pool";
import { renderFrame } from "../engine/renderer";
import { ExportAudioMixer, AUDIO_SAMPLE_RATE } from "./audio-mixer";
import { selectExportFormat } from "./select-format";

export type ExportProgress = {
  frame: number;
  total: number;
  format: "mp4" | "webm" | null;
  phase: "prepare" | "render" | "finalize";
};
export type ExportResult = {
  blob: Blob;
  filename: string;
  format: "mp4" | "webm";
};

export function exportFilename(title: string, extension: "mp4" | "webm") {
  return `${
    title
      .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "-")
      .replace(/[. ]+$/g, "")
      .slice(0, 150) || "Reel"
  }.${extension}`;
}

export async function exportReel(
  document: ReelProject,
  signal: AbortSignal,
  progress: (value: ExportProgress) => void,
): Promise<ExportResult> {
  const project = reelProjectSchema.parse(document);
  const duration = timelineDuration(project);
  if (!duration) throw new Error("Tambahkan klip sebelum mengekspor.");
  const total = Math.ceil(duration * project.fps);
  progress({ frame: 0, total, format: null, phase: "prepare" });
  const pool = new MediaPool();
  let output: Output | undefined;
  const cancel = () => {
    void output?.cancel().catch(() => {});
  };
  try {
    signal.throwIfAborted();
    await documentFontsReady();
    // Check every used visual source, including muted video; missing media must fail visibly.
    for (const track of project.tracks) {
      if (track.hidden || track.kind !== "video") continue;
      for (const clip of track.clips) {
        signal.throwIfAborted();
        if (!clip.assetId) continue;
        if (project.assets.find(asset => asset.id === clip.assetId)?.kind === "image") {
          await pool.getImageFrame(clip.assetId);
        } else {
          const entry = await pool.get(clip.assetId);
          const video = await entry.input.getPrimaryVideoTrack();
          if (!video || !(await video.canDecode()))
            throw new Error("Video sumber tidak dapat dibaca browser ini.");
        }
      }
    }
    const mixer = new ExportAudioMixer();
    await mixer.prepare(project, pool, signal);
    // Preserve fine visual detail; use the same request during probing and encoding.
    const videoQuality = new Quality("very-high");
    const videoOptions = {
      width: project.width,
      height: project.height,
      frameRate: project.fps,
      quality: videoQuality,
      latencyMode: "quality" as const,
    };
    const audioOptions = {
      sampleRate: AUDIO_SAMPLE_RATE,
      numberOfChannels: 2,
      quality: QUALITY_HIGH,
    };
    const format = await selectExportFormat(videoOptions, audioOptions, mixer.hasAudio, signal);
    const mp4 = format === "mp4";
    signal.throwIfAborted();
    const canvas = window.document.createElement("canvas");
    canvas.width = project.width;
    canvas.height = project.height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas ekspor tidak tersedia.");
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    const target = new BufferTarget();
    output = new Output({
      format: mp4 ? new Mp4OutputFormat() : new WebMOutputFormat(),
      target,
    });
    const video = new CanvasSource(canvas, {
      codec: mp4 ? "avc" : "vp9",
      quality: videoQuality,
      latencyMode: "quality",
      keyFrameInterval: 2,
    });
    const audio = mixer.hasAudio
      ? new AudioBufferSource({
          codec: mp4 ? "aac" : "opus",
          quality: QUALITY_HIGH,
        })
      : null;
    output.addVideoTrack(video, { frameRate: project.fps });
    if (audio) output.addAudioTrack(audio);
    signal.addEventListener("abort", cancel, { once: true });
    await output.start();
    for (let first = 0; first < total; first += project.fps) {
      const last = Math.min(first + project.fps, total);
      for (let frame = first; frame < last; frame++) {
        signal.throwIfAborted();
        const timestamp = frame / project.fps;
        await renderFrame(canvas, project, timestamp, pool);
        signal.throwIfAborted();
        await video.add(
          timestamp,
          Math.min(1 / project.fps, duration - timestamp),
        );
        progress({ frame: frame + 1, total, format, phase: "render" });
        // Yield to input/paint even for text-only projects whose frames resolve immediately.
        if (frame % 8 === 0)
          await new Promise((resolve) => setTimeout(resolve, 0));
      }
      if (audio) {
        const buffer = await mixer.render(
          first / project.fps,
          Math.min(last / project.fps, duration),
          signal,
        );
        signal.throwIfAborted();
        await audio.add(buffer);
      }
    }
    signal.throwIfAborted();
    video.close();
    audio?.close();
    progress({ frame: total, total, format, phase: "finalize" });
    await output.finalize();
    signal.throwIfAborted();
    if (!target.buffer?.byteLength)
      throw new Error("Ekspor tidak menghasilkan berkas.");
    const blob = new Blob([target.buffer], {
      type: mp4 ? "video/mp4" : "video/webm",
    });
    return { blob, filename: exportFilename(project.title, format), format };
  } catch (error) {
    if (output && output.state !== "finalized")
      await output.cancel().catch(() => {});
    if (signal.aborted)
      throw new DOMException("Ekspor dibatalkan.", "AbortError");
    throw error;
  } finally {
    signal.removeEventListener("abort", cancel);
    pool.dispose();
  }
}

async function documentFontsReady() {
  await window.document.fonts.ready;
}
