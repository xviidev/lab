import { MIN_CLIP_SECONDS, type ReelClip } from "@evetry/core/reel-document";

export type TimelineSnap = { time: number; offset: number };
export type SnapPoint = { time: number; priority: number };

/** Both clip edges can latch. A wider release radius prevents jitter at a boundary. */
export function snapClip({ clip, mode, target, points, zoom, fps, held, disabled, sourceDuration }: {
  clip: ReelClip; mode: "move" | "left" | "right"; target: number; points: SnapPoint[];
  zoom: number; fps: number; held?: TimelineSnap | null; disabled?: boolean; sourceDuration?: number;
}): { clip: ReelClip; snap: TimelineSnap | null } {
  const offsets = mode === "move" ? [0, clip.duration] : [0];
  const apply = (value: number) => editClip(clip, mode, value, sourceDuration);
  const edge = (next: ReelClip, offset: number) => mode === "right" ? next.start + next.duration : next.start + offset;
  const latch = (snap: TimelineSnap) => {
    const next = apply(snap.time - snap.offset);
    return Math.abs(edge(next, snap.offset) - snap.time) < 1e-6 ? { clip: next, snap } : null;
  };
  if (!disabled) {
    if (held && Math.abs(target + held.offset - held.time) * zoom <= 16) {
      const result = latch(held); if (result) return result;
    }
    const candidates = points.flatMap(point => offsets.map(offset => ({ ...point, offset, distance: Math.abs(target + offset - point.time) * zoom })))
      .filter(point => point.distance <= 8)
      .sort((a, b) => a.distance - b.distance || a.priority - b.priority);
    for (const candidate of candidates) {
      const result = latch({ time: candidate.time, offset: candidate.offset });
      if (result) return result;
    }
  }
  return { clip: apply(Math.round(target * fps) / fps), snap: null };
}

export function snapTime(
  time: number,
  points: number[],
  threshold: number,
  fps: number,
) {
  const nearest = points.reduce(
    (a, b) => (Math.abs(b - time) < Math.abs(a - time) ? b : a),
    Infinity,
  );
  return Math.max(
    0,
    Math.abs(nearest - time) <= threshold
      ? nearest
      : Math.round(time * fps) / fps,
  );
}

export function editClip(
  clip: ReelClip,
  mode: "move" | "left" | "right",
  target: number,
  sourceDuration?: number,
): ReelClip {
  if (mode === "move") return { ...clip, start: Math.max(0, target) };
  if (mode === "left") {
    const timed = !!clip.assetId && !clip.element;
    const delta = Math.max(
      timed ? -clip.in : -Infinity,
      -clip.start,
      Math.min(target - clip.start, clip.duration - MIN_CLIP_SECONDS),
    );
    return {
      ...clip,
      start: clip.start + delta,
      in: timed ? clip.in + delta : clip.in,
      duration: clip.duration - delta,
    };
  }
  return {
    ...clip,
    duration: Math.max(
      MIN_CLIP_SECONDS,
      Math.min(target - clip.start, (sourceDuration ?? Infinity) - clip.in),
    ),
  };
}
