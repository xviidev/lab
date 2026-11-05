import { sortedClips, type ReelClip, type ReelProject, type ReelTrack } from "@evetry/core/reel-document";

/** Array order is authoritative here. All other timeline times are derived from it. */
export function sequenceVideo(clips: ReelClip[]): ReelClip[] {
  let end = 0;
  return clips.map((clip, index) => {
    const previous = clips[index - 1];
    const duration = previous && clip.transitionIn
      ? Math.min(3, clip.transitionIn.duration, previous.duration / 2, clip.duration / 2) : 0;
    const start = end - duration;
    const transitionIn = duration && clip.transitionIn ? { ...clip.transitionIn, duration } : undefined;
    end = start + clip.duration;
    return { ...clip, start, transitionIn };
  });
}

export function magneticProject(project: ReelProject): ReelProject {
  return { ...project, tracks: project.tracks.map(track => track.kind === "video"
    ? { ...track, clips: sequenceVideo(sortedClips(track)) } : track) };
}

export function reorderVideo(track: ReelTrack, clipId: string, index: number): ReelTrack {
  if (track.kind !== "video") return track;
  const clips = sortedClips(track), clip = clips.find(item => item.id === clipId);
  if (!clip) return track;
  const others = clips.filter(item => item.id !== clipId);
  others.splice(Math.max(0, Math.min(others.length, index)), 0, clip);
  return { ...track, clips: sequenceVideo(others) };
}
