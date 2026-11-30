/** Reel timeline document. Times are seconds (float) to match Mediabunny's API. */
import { z } from "zod";

export const MIN_CLIP_SECONDS = 1 / 60;
export const MAX_REEL_AUDIO_RATE = 4;

export const REEL_ASPECT_PRESETS = [
  { id: "portrait", label: "9:16", width: 1080, height: 1920 },
  { id: "square", label: "1:1", width: 1080, height: 1080 },
  { id: "landscape", label: "16:9", width: 1920, height: 1080 },
  { id: "feed", label: "4:5", width: 1080, height: 1350 },
] as const;

export const reelTransformSchema = z.object({
  x: z.number().finite(),
  y: z.number().finite(),
  scale: z.number().finite().positive(),
  rotation: z.number().finite(),
  opacity: z.number().min(0).max(1),
});

const color = z.string().regex(/^#[\da-f]{6}$/i);
export const reelTextSchema = z.object({
  value: z.string().max(2000),
  fontSize: z.number().finite().positive(),
  color,
  stroke: color.optional(),
  strokeWidth: z.number().finite().min(0).max(100).optional(),
  boxWidth: z.number().finite().min(1).max(10000).optional(),
  background: z.object({
    color, opacity: z.number().min(0).max(1), padding: z.number().min(0).max(200),
  }).optional(),
  align: z.enum(["left", "center", "right"]),
  fontFamily: z.enum(["Figtree", "Outfit"]).optional(),
  fontWeight: z.union([z.literal(400), z.literal(600), z.literal(700)]).optional(),
});

export const reelNodeAnimationSchema = z.object({
  enter: z.enum(["none", "fade", "slide", "pop", "soft-pop"]),
  duration: z.number().finite().min(0.05).max(5),
  delay: z.number().finite().min(0).max(30),
  loop: z.enum(["none", "pulse", "float", "logo-reveal"]),
  period: z.number().finite().min(0.2).max(30),
  exit: z.enum(["none", "fade", "slide", "pop", "soft-pop"]).optional(),
  exitDuration: z.number().finite().min(0.05).max(5).optional(),
});
/** Versioned flat scene graph. Coordinates are relative to the composition's top-left. */
export const reelElementNodeSchema = z.object({
  id: z.string().min(1), name: z.string().max(120),
  kind: z.enum(["shape", "text", "logo"]),
  x: z.number().finite(), y: z.number().finite(),
  width: z.number().finite().positive().max(10000), height: z.number().finite().positive().max(10000),
  rotation: z.number().finite(), opacity: z.number().min(0).max(1),
  fill: color, stroke: color, strokeWidth: z.number().finite().min(0).max(100),
  radius: z.number().finite().min(0).max(500),
  shape: z.enum(["rectangle", "ellipse", "triangle", "star", "arrow"]),
  logo: z.enum(["evetry", "caseflip"]).optional(),
  text: z.string().max(2000), fontSize: z.number().finite().min(1).max(2000),
  fontFamily: z.enum(["Figtree", "Outfit"]), fontWeight: z.union([z.literal(400), z.literal(600), z.literal(700)]),
  align: z.enum(["left", "center", "right"]),
  animation: reelNodeAnimationSchema,
});
export const reelElementSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("shape"), shape: z.enum(["rectangle", "ellipse", "triangle", "star", "arrow"]),
    width: z.number().finite().positive().max(10000), height: z.number().finite().positive().max(10000),
    fill: color, stroke: color, strokeWidth: z.number().min(0).max(100), radius: z.number().min(0).max(500) }),
  z.object({ kind: z.literal("image"), width: z.number().finite().positive().max(10000),
    height: z.number().finite().positive().max(10000) }),
  z.object({ kind: z.literal("composition"), version: z.literal(1),
    templateId: z.string().min(1).max(120),
    width: z.number().finite().positive().max(10000), height: z.number().finite().positive().max(10000),
    nodes: z.array(reelElementNodeSchema).min(1).max(100).refine(nodes => new Set(nodes.map(node => node.id)).size === nodes.length,
      "ID bagian elemen harus unik."),
  }),
]);
export const REEL_TRANSITION_KINDS = ["fade", "wipe", "wipe-left", "wipe-up", "wipe-down", "slide", "slide-right", "slide-up", "slide-down", "circle", "diamond", "blinds", "zoom", "jump", "snap-zoom", "whip"] as const;
export const reelTransitionSchema = z.object({ kind: z.enum(REEL_TRANSITION_KINDS),
  duration: z.number().finite().positive().max(3) });

export const reelClipSchema = z.object({
  id: z.string().min(1),
  assetId: z.string().min(1).nullable(),
  start: z.number().finite().nonnegative(),
  duration: z.number().finite().positive(),
  in: z.number().finite().nonnegative(),
  audioRate: z.number().finite().min(1).max(MAX_REEL_AUDIO_RATE).optional(),
  reversed: z.boolean().optional(),
  volume: z.number().min(0).max(1),
  transform: reelTransformSchema,
  text: reelTextSchema.optional(),
  element: reelElementSchema.optional(),
  name: z.string().max(200).optional(),
  transitionIn: reelTransitionSchema.optional(),
});

export const reelTrackSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(["video", "audio", "text", "element"]),
  name: z.string().max(120),
  muted: z.boolean(),
  hidden: z.boolean(),
  clips: z.array(reelClipSchema),
});

/** Metadata only. The binary lives in the `reelAssets` table, never in the document. */
export const reelAssetSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(300),
  kind: z.enum(["video", "audio", "image"]),
  audioRole: z.literal("sfx").optional(),
  hasAudio: z.boolean().optional(),
  duration: z.number().finite().nonnegative(),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
});

export const reelProjectSchema = z.preprocess((value) => {
  if (value && typeof value === "object" && "version" in value && value.version === 1)
    return { ...value, version: 2 };
  return value;
}, z.object({
  version: z.literal(2),
  id: z.string().uuid(),
  title: z.string().min(1).max(200),
  width: z.number().int().positive().max(7680),
  height: z.number().int().positive().max(7680),
  fps: z.union([z.literal(24), z.literal(30), z.literal(60)]),
  updatedAt: z.number().finite().nonnegative(),
  // Defaulted so projects saved before the media library existed still parse.
  assets: z.array(reelAssetSchema).default([]),
  tracks: z.array(reelTrackSchema),
}));

export type ReelTransform = z.infer<typeof reelTransformSchema>;
export type ReelText = z.infer<typeof reelTextSchema>;
export type ReelClip = z.infer<typeof reelClipSchema>;
export type ReelTrack = z.infer<typeof reelTrackSchema>;
export type ReelProject = z.infer<typeof reelProjectSchema>;
export type ReelElement = z.infer<typeof reelElementSchema>;
export type ReelElementNode = z.infer<typeof reelElementNodeSchema>;
export type ReelComposition = Extract<ReelElement, { kind: "composition" }>;
export type ReelTransition = z.infer<typeof reelTransitionSchema>;
export type ReelTrackKind = ReelTrack["kind"];

export function clipSourceTime(clip: ReelClip, offset: number): number {
  const elapsed = Math.min(clip.duration, Math.max(0, offset));
  return clip.in + (clip.reversed ? clip.duration - elapsed : elapsed) * (clip.audioRate ?? 1);
}

/** Sample inside the trim's exclusive upper boundary when playing backwards. */
export function clipVideoTime(clip: ReelClip, offset: number): number {
  const time = clipSourceTime(clip, offset);
  return clip.reversed ? Math.max(clip.in, time - 1e-6) : time;
}

/** Small launcher pointer; the complete document remains the authority. */
export function reelSummaryData(project: ReelProject) {
  return {
    aspect:
      REEL_ASPECT_PRESETS.find(
        (p) => p.width === project.width && p.height === project.height,
      )?.id ?? ("portrait" as const),
    fps: project.fps,
  };
}

export const defaultReelTransform: ReelTransform = {
  x: 0,
  y: 0,
  scale: 1,
  rotation: 0,
  opacity: 1,
};

/** End of the last clip on a track. Clips never contribute before their own start. */
export function trackEnd(track: ReelTrack): number {
  return track.clips.reduce(
    (end, clip) => Math.max(end, clip.start + clip.duration),
    0,
  );
}

/**
 * Timeline length is derived, never stored, so it cannot drift from the clips.
 * Muted and hidden tracks still count: hiding a track must not shorten an export.
 */
export function timelineDuration(project: ReelProject): number {
  return project.tracks.reduce(
    (end, track) => Math.max(end, trackEnd(track)),
    0,
  );
}

/** Keep a clip inside its source and above the minimum length. */
export function clampClip(clip: ReelClip, sourceDuration?: number): ReelClip {
  const start = Math.max(0, clip.start);
  const volume = Math.min(1, Math.max(0, clip.volume));
  if (sourceDuration === undefined || !Number.isFinite(sourceDuration)) {
    return {
      ...clip,
      start,
      volume,
      in: Math.max(0, clip.in),
      duration: Math.max(MIN_CLIP_SECONDS, clip.duration),
    };
  }
  const rate = clip.audioRate ?? 1;
  const minimum = sourceDuration > 0 ? Math.min(MIN_CLIP_SECONDS, sourceDuration / rate) : MIN_CLIP_SECONDS;
  const limit = Math.max(0, sourceDuration - minimum * rate);
  const inPoint = Math.min(Math.max(0, clip.in), limit);
  const available = Math.max(minimum, (sourceDuration - inPoint) / rate);
  return {
    ...clip,
    start,
    volume,
    in: inPoint,
    duration: Math.min(Math.max(minimum, clip.duration), available),
  };
}

/** Clips are returned sorted by start so the renderer can walk them in order. */
export function sortedClips(track: ReelTrack): ReelClip[] {
  return [...track.clips].sort((a, b) => a.start - b.start);
}

export function clipLabel(clip: ReelClip, project: ReelProject) {
  return clip.name || clip.text?.value || project.assets.find(asset => asset.id === clip.assetId)?.name || "Klip";
}

export function isEmbeddedReelSvg(svg: string) {
  if (svg.length > 100000 || !/^\s*<svg[\s>]/i.test(svg) ||
      /<(?:[\w-]+:)?(?:script|foreignObject|style)\b|<!DOCTYPE|<!ENTITY|<\?xml-stylesheet|\son\w+\s*=|@import|\\/i.test(svg) ||
      /\b(?:href|src)\s*=\s*["'](?!#)/i.test(svg)) return false;
  const references = svg.match(/url\([^)]*\)/gi) ?? [];
  if ((svg.match(/url\(/gi)?.length ?? 0) !== references.length) return false;
  return references.every(reference => {
    let value = reference.slice(4, -1).trim();
    if (value[0] === "'" || value[0] === '"') {
      if (value.at(-1) !== value[0]) return false;
      value = value.slice(1, -1);
    }
    return /^#[\w:.-]+$/.test(value);
  });
}

/** The clip visible at `time` on this track, if any. */
export function clipAt(track: ReelTrack, time: number): ReelClip | null {
  return (
    sortedClips(track).find(
      (clip) => time >= clip.start && time < clip.start + clip.duration,
    ) ?? null
  );
}
