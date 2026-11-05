/** Reel document helpers are owned by @evetry/core so the app can reuse them. */
export {
  MIN_CLIP_SECONDS,
  REEL_ASPECT_PRESETS,
  clampClip,
  clipAt,
  defaultReelTransform,
  reelProjectSchema,
  sortedClips,
  timelineDuration,
  trackEnd,
} from "@evetry/core/reel-document";
export type {
  ReelClip,
  ReelProject,
  ReelText,
  ReelTrack,
  ReelTrackKind,
  ReelTransform,
} from "@evetry/core/reel-document";
