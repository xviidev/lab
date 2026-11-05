import { sortedClips, type ReelClip, type ReelProject, type ReelTrack, type ReelTransition } from "@evetry/core/reel-document";

export function incomingTransition(track: ReelTrack, clip: ReelClip) {
  if (!clip.transitionIn || track.kind !== "video") return null;
  const clips = sortedClips(track), previous = clips[clips.findIndex(item => item.id === clip.id) - 1];
  if (!previous || previous.start >= clip.start) return null;
  const duration = Math.min(clip.transitionIn.duration, previous.start + previous.duration - clip.start,
    previous.duration / 2, clip.duration / 2);
  return duration > 1e-6 ? { ...clip.transitionIn, duration, previous } : null;
}

export function transitionProgress(track: ReelTrack, clip: ReelClip, time: number) {
  const transition = incomingTransition(track, clip);
  return transition ? Math.max(0, Math.min(1, (time - clip.start) / transition.duration)) : 1;
}

export function audioTransitionGain(track: ReelTrack, clip: ReelClip, time: number) {
  let gain = transitionProgress(track, clip, time);
  for (const next of track.clips) {
    if (time < next.start || time >= next.start + next.duration) continue;
    if (incomingTransition(track, next)?.previous.id === clip.id)
      gain *= 1 - transitionProgress(track, next, time);
  }
  return gain;
}

/** Apply overlap and ripple following clips in one history entry. */
export function applyTransition(project: ReelProject, trackId: string, clipId: string, transition: ReelTransition | null) {
  const track = project.tracks.find(item => item.id === trackId);
  if (!track || track.kind !== "video") return project;
  const clips = sortedClips(track), index = clips.findIndex(item => item.id === clipId);
  const clip = clips[index], previous = clips[index - 1];
  if (!clip || !previous) return project;
  const duration = transition ? Math.min(3, transition.duration, previous.duration / 2, clip.duration / 2) : 0;
  const start = previous.start + previous.duration - duration, delta = start - clip.start;
  return { ...project, tracks: project.tracks.map(item => item.id !== trackId ? item : {
    ...item, clips: item.clips.map(current => current.id === clipId
      ? { ...current, start, transitionIn: transition ? { ...transition, duration } : undefined }
      : current.start >= clip.start ? { ...current, start: Math.max(0, current.start + delta) } : current),
  }) };
}
