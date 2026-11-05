import { useRef, type PointerEvent } from "react";
import { useReel } from "../store/use-reel";

export function TimelineRuler({ zoom, length, duration, fps, from, to }: {
  zoom: number; length: number; duration: number; fps: number; from: number; to: number;
}) {
  const playhead = useReel(state => state.playhead);
  const pointer = useRef<number | null>(null);
  const step = Math.max(1, Math.ceil(48 / zoom));
  const first = Math.floor(from / zoom / step) * step;
  const last = Math.min(Math.ceil(length), Math.ceil(to / zoom / step) * step);
  const seek = (time: number) => {
    const state = useReel.getState();
    state.setPlaying(false);
    state.setPlayhead(Math.min(duration, Math.max(0, Math.round(time * fps) / fps)));
  };
  const seekPointer = (event: PointerEvent) =>
    seek((event.clientX - event.currentTarget.getBoundingClientRect().left) / zoom);
  return (
    <div role="slider" aria-label="Posisi timeline" tabIndex={0}
      aria-valuemin={0} aria-valuemax={duration} aria-valuenow={playhead}
      aria-valuetext={`${playhead.toFixed(2)} detik`} aria-orientation="horizontal"
      className="relative ml-20 h-6 touch-none select-none cursor-crosshair"
      onPointerDown={event => {
        if (event.button !== 0) return;
        event.preventDefault();
        pointer.current = event.pointerId;
        event.currentTarget.setPointerCapture(event.pointerId);
        event.currentTarget.focus({ preventScroll: true });
        seekPointer(event);
      }}
      onPointerMove={event => { if (pointer.current === event.pointerId) seekPointer(event); }}
      onPointerUp={() => { pointer.current = null; }}
      onPointerCancel={() => { pointer.current = null; }}
      onKeyDown={event => {
        const delta = (event.shiftKey ? 10 : 1) / fps;
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
        event.preventDefault(); event.stopPropagation();
        seek(event.key === "Home" ? 0 : event.key === "End" ? duration :
          useReel.getState().playhead + (event.key === "ArrowLeft" ? -delta : delta));
      }}
    >
      {Array.from({ length: Math.max(0, Math.floor((last - first) / step) + 1) }, (_, i) => first + i * step).map(time => (
        <span key={time} className="absolute top-0 h-6 border-l border-border text-xs text-muted-foreground"
          style={{ left: time * zoom, width: step * zoom }}>{time}s</span>
      ))}
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 w-px bg-primary" style={{ left: playhead * zoom }} />
    </div>
  );
}
