import type { ReelProject } from "@evetry/core/reel-document";

/** Only contiguous cuts of the same source can safely share a sequential decoder. */
export function previewStreams(project: ReelProject) {
  const streams = new Map<string, string>();
  for (const track of project.tracks) {
    if (track.kind !== "video" || track.hidden) continue;
    const clips = [...track.clips].sort((a, b) => a.start - b.start);
    for (let i = 0; i < clips.length; i++) {
      const clip = clips[i]!;
      const previous = clips[i - 1];
      const contiguous = previous && clip.assetId &&
        !clip.reversed && !previous.reversed &&
        clip.assetId === previous.assetId &&
        Math.abs(previous.start + previous.duration - clip.start) < 1e-7 &&
        Math.abs(previous.in + previous.duration - clip.in) < 1e-7;
      streams.set(clip.id, contiguous ? streams.get(previous.id)! : clip.id);
    }
  }
  return streams;
}
