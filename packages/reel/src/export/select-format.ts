import { canEncodeVideo, canEncodeAudio } from "mediabunny";
import { probeCodecSupport } from "../engine/codec-support";

export async function selectExportFormat(
  video: Parameters<typeof canEncodeVideo>[1],
  audio: Parameters<typeof canEncodeAudio>[1],
  hasAudio: boolean,
  signal: AbortSignal,
): Promise<"mp4" | "webm"> {
  const supportedVideo = (codec: "avc" | "vp9") =>
    probeCodecSupport(() => canEncodeVideo(codec, video), signal);
  const supportedAudio = (codec: "aac" | "opus") =>
    probeCodecSupport(() => canEncodeAudio(codec, audio), signal);
  if (await supportedVideo("avc") && (!hasAudio || await supportedAudio("aac"))) return "mp4";
  if (await supportedVideo("vp9") && (!hasAudio || await supportedAudio("opus"))) return "webm";
  throw new Error("Browser ini tidak menyediakan encoder MP4 atau WebM untuk proyek ini. Coba Chrome atau Edge terbaru.");
}
