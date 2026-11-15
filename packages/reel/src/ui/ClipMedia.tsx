import { useMemo } from "react";
import { clipSourceTime, clipVideoTime, type ReelClip } from "@evetry/core/reel-document";
import type { TimelineResource } from "./use-timeline-media";
import { thumbnailIndex, waveformRange } from "../engine/timeline-media";

export function ClipMedia({ clip, resource, zoom, from, to, muted }: {
  clip: ReelClip; resource?: TimelineResource; zoom: number; from: number; to: number; muted: boolean;
}) {
  const left = Math.max(0, from - clip.start * zoom);
  const right = Math.min(clip.duration * zoom, to - clip.start * zoom);
  const path = useMemo(() => {
    if (!resource?.data.peaks.length || clip.reversed || right <= left) return "";
    const { peaks, duration } = resource.data;
    const reference = peaks.reduce((maximum, value) => Math.max(maximum, value), 0) || 1;
    const segments: string[] = [];
    for (let x = 0; x < right - left; x += 2) {
      const peak = waveformRange(peaks, duration, clipSourceTime(clip, (left + x) / zoom),
        clipSourceTime(clip, (left + x + 2) / zoom));
      const amplitude = Math.max(0.5, Math.sqrt(Math.min(1, peak * clip.volume / reference)) * 7);
      segments.push(`M${x.toFixed(1)},${(8 - amplitude).toFixed(1)}v${(amplitude * 2).toFixed(1)}`);
    }
    return segments.join("");
  }, [resource, clip, left, right, zoom]);
  if (!resource || right <= left) return null;
  const times = resource.data.thumbnails.map(frame => frame.time);
  const tiles = [];
  if (times.length) for (let tile = Math.floor(left / 64); tile < Math.ceil(right / 64); tile++) {
    const index = thumbnailIndex(times, clipVideoTime(clip, (tile * 64 + 32) / zoom));
    tiles.push(<img key={tile} src={resource.urls[index]} alt="" draggable={false}
      className="absolute h-6 object-cover" style={{ left: tile * 64, width: 64 }} />);
  }
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-6 overflow-hidden">
      {tiles}
      {path && <svg data-reel-waveform className="absolute bottom-0 bg-background/80 text-primary"
        style={{ left, opacity: muted ? 0.3 : 1 }} width={right - left} height={12} viewBox={`0 0 ${right - left} 16`} preserveAspectRatio="none">
        <path d={path} stroke="currentColor" strokeWidth={1} />
      </svg>}
    </div>
  );
}
