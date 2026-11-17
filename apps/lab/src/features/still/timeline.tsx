import { memo, useEffect, useRef, useState, type PointerEvent } from "react";
import { Minus, Plus } from "lucide-react";
import { Button } from "@evetry/ui/components/ui/button";
import { readVideo, timeLabel } from "./video";

type Video = Awaited<ReturnType<typeof readVideo>>;
const thumbnailCount = 24;

export function StillTimeline({ video, index, position, interacting, onSelect, onScrub }: {
  video: Video;
  index: number;
  position: number;
  interacting: boolean;
  onSelect: (index: number) => void;
  onScrub: (position: number, dragging: boolean) => void;
}) {
  const { timestamps, duration } = video;
  const [zoom, setZoom] = useState(1);
  const scroller = useRef<HTMLDivElement>(null);
  const timeline = useRef<HTMLDivElement>(null);
  const pointer = useRef<{ id: number; left: number; width: number; position: number } | null>(null);
  const touchStart = useRef<number | null>(null);
  const pending = useRef<number | null>(null);
  const last = timestamps.length - 1;
  const fraction = duration ? Math.min(1, position / duration) : 0;

  useEffect(() => () => cancelPending(), []);

  useEffect(() => {
    const view = scroller.current;
    const strip = timeline.current;
    if (!view || !strip || pointer.current !== null) return;
    const x = fraction * strip.clientWidth;
    if (x < view.scrollLeft || x > view.scrollLeft + view.clientWidth - 2)
      view.scrollLeft = x - view.clientWidth / 2;
  }, [fraction, zoom]);

  function timeAt(clientX: number, bounds: { left: number; width: number }) {
    return duration * Math.max(0, Math.min(1, (clientX - bounds.left) / bounds.width));
  }

  function cancelPending() {
    if (pending.current !== null) cancelAnimationFrame(pending.current);
    pending.current = null;
  }

  function endScrub(event: PointerEvent<HTMLDivElement>, useReleasePosition: boolean) {
    const drag = pointer.current;
    if (drag?.id !== event.pointerId) return;
    pointer.current = null;
    cancelPending();
    onScrub(useReleasePosition ? timeAt(event.clientX, drag) : drag.position, false);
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
            const { left, width } = event.currentTarget.getBoundingClientRect();
            const position = timeAt(event.clientX, { left, width });
            pointer.current = { id: event.pointerId, left, width, position };
            event.currentTarget.setPointerCapture(event.pointerId);
            onScrub(position, true);
          }}
          onPointerMove={event => {
            const drag = pointer.current;
            if (drag?.id !== event.pointerId) return;
            drag.position = timeAt(event.clientX, drag);
            if (pending.current !== null) return;
            pending.current = requestAnimationFrame(() => {
              pending.current = null;
              onScrub(drag.position, true);
            });
          }}
          onPointerUp={event => {
            if (touchStart.current !== null && Math.abs(event.clientX - touchStart.current) < 8)
              onScrub(timeAt(event.clientX, event.currentTarget.getBoundingClientRect()), false);
            touchStart.current = null;
            endScrub(event, true);
          }}
          onPointerCancel={event => { touchStart.current = null; endScrub(event, false); }}
          onLostPointerCapture={event => endScrub(event, false)}
          onKeyDown={event => {
            const step = event.shiftKey ? 10 : 1;
            const target = { ArrowLeft: index - step, ArrowDown: index - step, ArrowRight: index + step, ArrowUp: index + step, Home: 0, End: last }[event.key];
            if (target === undefined) return;
            event.preventDefault();
            onSelect(target);
          }}
        >
          <Filmstrip video={video} tiles={tiles} interacting={interacting} />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute inset-y-0 left-0 right-0.5" style={{ transform: `translateX(${fraction * 100}%)` }}>
              <span className="absolute inset-y-0 w-0.5 bg-primary before:absolute before:-left-1 before:size-2.5 before:rounded-sm before:bg-primary" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const Filmstrip = memo(function Filmstrip({ video, tiles, interacting }: {
  video: Video;
  tiles: number;
  interacting: boolean;
}) {
  const { duration, timestamps, thumbnailSink } = video;
  const [thumbnails, setThumbnails] = useState<string[]>([]);
  const busy = useRef(false);
  useEffect(() => { busy.current = interacting; }, [interacting]);

  useEffect(() => {
    let active = true;
    const urls: string[] = [];
    async function load() {
      const canvas = document.createElement("canvas");
      canvas.width = 128;
      canvas.height = 72;
      const context = canvas.getContext("2d");
      if (!context) return;
      const sampleTimes = Array.from({ length: thumbnailCount }, (_, i) =>
        timestamps[0] + duration * ((i + 0.5) / thumbnailCount));
      const frames = thumbnailSink.canvasesAtTimestamps(sampleTimes);
      try {
        for (let i = 0; active && i < thumbnailCount; i++) {
          while (active && busy.current) await new Promise(resolve => setTimeout(resolve, 120));
          if (!active) break;
          const { value: frame, done } = await frames.next();
          if (!active || done) break;
          if (frame) context.drawImage(frame.canvas, 0, 0);
          const blob = frame && await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/jpeg", 0.7));
          if (!active) break;
          const url = blob ? URL.createObjectURL(blob) : "";
          urls.push(url);
          setThumbnails([...urls]);
        }
      } finally {
        await frames.return();
      }
    }
    const timer = window.setTimeout(() => { void load().catch(() => {}); }, 250);
    return () => {
      active = false;
      window.clearTimeout(timer);
      for (const url of urls) if (url) URL.revokeObjectURL(url);
    };
  }, [duration, thumbnailSink, timestamps]);

  const grid = { gridTemplateColumns: `repeat(${tiles}, 1fr)` };
  return (
    <>
      <div aria-hidden="true" className="grid h-6 text-[10px] text-muted-foreground tabular-nums" style={grid}>
        {Array.from({ length: tiles }, (_, i) => (
          <span className="overflow-hidden border-l pl-1" key={i}>{timeLabel(duration * i / tiles)}</span>
        ))}
      </div>
      <div aria-hidden="true" className="grid h-14 overflow-hidden rounded-md bg-muted sm:h-20" style={grid}>
        {Array.from({ length: tiles }, (_, i) => {
          const thumbnail = thumbnails[Math.floor((i + 0.5) * thumbnailCount / tiles)];
          return <div className="min-w-0 overflow-hidden border-r" key={i}>{thumbnail && <img src={thumbnail} alt="" draggable={false} className="size-full object-contain" />}</div>;
        })}
      </div>
    </>
  );
});
