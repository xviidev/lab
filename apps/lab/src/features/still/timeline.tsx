import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Minus, Plus } from "lucide-react";
import { Button } from "@evetry/ui/components/ui/button";
import { frameAtTime, readVideo, timeLabel } from "./video";

type Video = Awaited<ReturnType<typeof readVideo>>;
const thumbnailCount = 24;

export function StillTimeline({ video, index, position, onSelect }: {
  video: Video;
  index: number;
  position: number;
  onSelect: (index: number) => void;
}) {
  const { timestamps, duration, thumbnailSink } = video;
  const [zoom, setZoom] = useState(1);
  const [thumbnails, setThumbnails] = useState<string[]>([]);
  const scroller = useRef<HTMLDivElement>(null);
  const timeline = useRef<HTMLDivElement>(null);
  const pointer = useRef<number | null>(null);
  const touchStart = useRef<number | null>(null);
  const last = timestamps.length - 1;
  const fraction = duration ? Math.min(1, position / duration) : 0;

  useEffect(() => {
    let active = true;
    async function load() {
      const canvas = document.createElement("canvas");
      canvas.width = 128;
      canvas.height = 72;
      const context = canvas.getContext("2d");
      if (!context) return;
      const sampleTimes = Array.from({ length: thumbnailCount }, (_, i) =>
        timestamps[0] + duration * ((i + 0.5) / thumbnailCount));
      for await (const frame of thumbnailSink.canvasesAtTimestamps(sampleTimes)) {
        if (!active) return;
        if (frame) context.drawImage(frame.canvas, 0, 0);
        const thumbnail = frame ? canvas.toDataURL("image/jpeg", 0.7) : "";
        setThumbnails(items => [...items, thumbnail]);
      }
    }
    const timer = window.setTimeout(() => { void load().catch(() => {}); }, 150);
    return () => { active = false; window.clearTimeout(timer); };
  }, [duration, thumbnailSink, timestamps]);

  useEffect(() => {
    const view = scroller.current;
    const strip = timeline.current;
    if (!view || !strip || pointer.current !== null) return;
    const x = fraction * strip.clientWidth;
    if (x < view.scrollLeft || x > view.scrollLeft + view.clientWidth - 2)
      view.scrollLeft = x - view.clientWidth / 2;
  }, [fraction, zoom]);

  function scrub(event: PointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
    onSelect(frameAtTime(timestamps, timestamps[0] + ratio * duration));
  }

  const tiles = zoom * 6;
  return (
    <section aria-label="Garis waktu Still" className="shrink-0 border-t bg-card">
      <div className="flex items-center justify-between gap-2 border-b px-3 py-1.5">
        <h2 className="text-sm font-medium">Garis waktu</h2>
        <div className="flex items-center gap-1">
          <Button size="icon-sm" variant="ghost" aria-label="Perkecil garis waktu" title="Perkecil garis waktu" disabled={zoom === 1} onClick={() => setZoom(zoom / 2)}><Minus /></Button>
          <span className="min-w-8 text-center text-xs text-muted-foreground tabular-nums">{zoom}×</span>
          <Button size="icon-sm" variant="ghost" aria-label="Perbesar garis waktu" title="Perbesar garis waktu" disabled={zoom === 4} onClick={() => setZoom(zoom * 2)}><Plus /></Button>
        </div>
      </div>
      <div ref={scroller} className="overflow-x-auto p-3">
        <div
          ref={timeline}
          role="slider"
          tabIndex={0}
          aria-label="Bingkai video"
          aria-valuemin={1}
          aria-valuemax={timestamps.length}
          aria-valuenow={index + 1}
          aria-valuetext={`Bingkai ${index + 1}, ${timeLabel(position)}`}
          className={`relative cursor-crosshair select-none focus-visible:outline-2 focus-visible:outline-ring ${zoom > 1 ? "touch-pan-x" : "touch-none"}`}
          style={{ width: `${zoom * 100}%` }}
          onPointerDown={event => {
            if (event.button !== 0) return;
            event.currentTarget.focus({ preventScroll: true });
            if (event.pointerType === "touch" && zoom > 1) {
              touchStart.current = event.clientX;
              return;
            }
            scrub(event);
            pointer.current = event.pointerId;
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={event => { if (pointer.current === event.pointerId) scrub(event); }}
          onPointerUp={event => {
            if (touchStart.current !== null && Math.abs(event.clientX - touchStart.current) < 8) scrub(event);
            touchStart.current = null;
          }}
          onPointerCancel={() => { touchStart.current = null; }}
          onLostPointerCapture={() => { pointer.current = null; }}
          onKeyDown={event => {
            const step = event.shiftKey ? 10 : 1;
            const target = { ArrowLeft: index - step, ArrowDown: index - step, ArrowRight: index + step, ArrowUp: index + step, Home: 0, End: last }[event.key];
            if (target === undefined) return;
            event.preventDefault();
            onSelect(target);
          }}
        >
          <div aria-hidden="true" className="grid h-6 text-[10px] text-muted-foreground tabular-nums" style={{ gridTemplateColumns: `repeat(${tiles}, 1fr)` }}>
            {Array.from({ length: tiles }, (_, i) => (
              <span className="overflow-hidden border-l pl-1" key={i}>{timeLabel(duration * i / tiles)}</span>
            ))}
          </div>
          <div aria-hidden="true" className="grid h-14 overflow-hidden rounded-md bg-muted sm:h-20" style={{ gridTemplateColumns: `repeat(${tiles}, 1fr)` }}>
            {Array.from({ length: tiles }, (_, i) => {
              const thumbnail = thumbnails[Math.floor((i + 0.5) * thumbnailCount / tiles)];
              return <div className="min-w-0 overflow-hidden border-r" key={i}>{thumbnail && <img src={thumbnail} alt="" draggable={false} className="size-full object-contain" />}</div>;
            })}
          </div>
          <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 w-0.5 bg-primary before:absolute before:-left-1 before:size-2.5 before:rounded-sm before:bg-primary" style={{ left: `clamp(0px, ${fraction * 100}%, calc(100% - 2px))` }} />
        </div>
      </div>
    </section>
  );
}
