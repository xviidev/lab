import { useShallow } from "zustand/react/shallow";
import { createPortal } from "react-dom";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Button } from "@evetry/ui/components/ui/button";
import { Slider } from "@evetry/ui/components/ui/slider";
import { cn } from "@evetry/ui/lib/utils";
import { timelineDuration, sortedClips, clipLabel, clipVideoTime, type ReelClip, type ReelProject } from "@evetry/core/reel-document";
import { thumbnailIndex } from "../engine/timeline-media";
import { sequenceVideo } from "../engine/magnetic-timeline";
import { useReel } from "../store/use-reel";
import { editClip, snapClip, type TimelineSnap } from "../engine/timeline";
import { useTimelineMedia } from "./use-timeline-media";
import { ClipMedia } from "./ClipMedia";
import { TimelineRuler } from "./TimelineRuler";
import { Scissors, Trash2, Copy, Film, Music, Type, Shapes, Blend, LoaderCircle } from "lucide-react";

function ClipActions({ trackId, clip }: { trackId?: string; clip?: ReelClip }) {
  const { playhead, splitClip, removeClip, duplicateClip } = useReel(
    useShallow((s) => ({
      playhead: s.playhead,
      splitClip: s.splitClip,
      removeClip: s.removeClip,
      duplicateClip: s.duplicateClip,
    })),
  );
  return (
    <>
      <Button
        size="sm"
        variant="outline"
        aria-label="Pisah klip" title="Pisah klip (S)"
        disabled={
          !clip ||
          playhead <= clip.start ||
          playhead >= clip.start + clip.duration
        }
        onClick={() => trackId && clip && splitClip(trackId, clip.id, playhead)}
      >
        <span className="hidden sm:inline">Pisah klip</span>
        <Scissors data-icon="inline-end" />
      </Button>
      <Button
        size="sm"
        variant="ghost"
        aria-label="Hapus klip" title="Hapus klip (Delete)"
        disabled={!clip}
        onClick={() => trackId && clip && removeClip(trackId, clip.id)}
      >
        <span className="hidden sm:inline">Hapus klip</span>
        <Trash2 data-icon="inline-end" />
      </Button>
      <Button size="sm" variant="ghost" aria-label="Gandakan" title="Gandakan klip" disabled={!clip} onClick={() => trackId && clip && duplicateClip(trackId, clip.id)}><Copy data-icon="inline-start" /><span className="hidden sm:inline">Gandakan</span></Button>
    </>
  );
}
function Playhead({ zoom }: { zoom: number }) {
  const time = useReel((s) => s.playhead);
  return (
    <div
      className="pointer-events-none absolute inset-y-0 w-px bg-primary"
      style={{ left: 80 + time * zoom }}
    />
  );
}
export function Timeline({ preparingMedia = false, onTransition, onInspect }: { preparingMedia?: boolean; onTransition?: () => void; onInspect?: () => void }) {
  const state = useReel(
    useShallow((s) => ({
      project: s.project,
      playing: s.playing,
      selectedClipId: s.selectedClipId,
      setSelectedClip: s.setSelectedClip,
      setPlaying: s.setPlaying,
      setPlayhead: s.setPlayhead,
      updateClip: s.updateClip,
    })),
  );
  const [zoom, setZoom] = useState(60);
  const scroller = useRef<HTMLDivElement>(null);
  const pan = useRef<{ x: number; left: number } | null>(null);
  const [viewport, setViewport] = useState({ left: 0, width: 1024 });
  const [draft, setDraft] = useState<ReelClip | null>(null);
  const [snapGuide, setSnapGuide] = useState<number | null>(null);
  const [reorder, setReorder] = useState<{ track: string; clip: string; index: number; x: number; y: number } | null>(null);
  const suppressClick = useRef(false);
  const gesture = useRef<{
    x: number;
    y: number;
    clip: ReelClip;
    track: string;
    mode: "move" | "left" | "right";
    next: ReelClip;
    origin: ReelProject;
    scroll: number;
    snap?: TimelineSnap | null;
    reorder?: { index: number; originalIndex: number; scroll: number };
  } | null>(null);
  const { project } = state;
  useEffect(() => {
    if (!gesture.current || gesture.current.origin === project) return;
    if (gesture.current.reorder && scroller.current) scroller.current.scrollLeft = gesture.current.reorder.scroll;
    gesture.current = null; setReorder(null); setDraft(null); setSnapGuide(null);
  }, [project]);
  useEffect(() => {
    const node = scroller.current;
    if (!node) return;
    const measure = () => setViewport({ left: node.scrollLeft, width: node.clientWidth });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    const wheel = (event: WheelEvent) => {
      if (!event.shiftKey || !event.deltaY) return;
      event.preventDefault(); node.scrollLeft += event.deltaY;
    };
    node.addEventListener("wheel", wheel, { passive: false });
    return () => { observer.disconnect(); node.removeEventListener("wheel", wheel); };
  }, [project?.id]);
  const from = Math.max(0, viewport.left - 80 - 128);
  const to = viewport.left + viewport.width - 80 + 128;
  const visibleAssets = [...new Set(project?.tracks.flatMap(track => track.clips
    .filter(clip => clip.assetId && (track.kind === "video" || track.kind === "audio") && (reorder || clip.start * zoom < to && (clip.start + clip.duration) * zoom > from))
    .map(clip => clip.assetId!)) ?? [])].sort();
  const media = useTimelineMedia(project?.id, visibleAssets, preparingMedia || state.playing);
  if (!project) return null;
  const selectedTrack = project.tracks.find((t) =>
    t.clips.some((c) => c.id === state.selectedClipId),
  );
  const selected = selectedTrack?.clips.find(
    (c) => c.id === state.selectedClipId,
  );
  const length = Math.max(10, timelineDuration(project) + 2);
  const displayTracks = project.tracks.map(track => track.kind === "video" && draft
    ? { ...track, clips: sequenceVideo(sortedClips(track).map(clip => clip.id === draft.id ? draft : clip)) } : track);
  const lanes = new Map<string, number>(), laneCounts = new Map<string, number>();
  for (const track of displayTracks) {
    const ends: number[] = [];
    for (const clip of sortedClips(track)) {
      const available = track.kind === "element" || track.kind === "audio"
        ? ends.findIndex(end => end <= clip.start + 1e-6)
        : 0;
      const lane = available < 0 ? ends.length : available;
      lanes.set(clip.id, lane); ends[lane] = clip.start + clip.duration;
    }
    laneCounts.set(track.id, Math.max(1, ends.length));
  }
  function begin(
    event: PointerEvent,
    clip: ReelClip,
    track: string,
    mode: "move" | "left" | "right",
  ) {
    event.stopPropagation();
    suppressClick.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
    state.setPlaying(false);
    state.setSelectedClip(clip.id);
    setSnapGuide(null);
    gesture.current = { x: event.clientX, y: event.clientY, clip, track, mode, next: clip, origin: project!, scroll: scroller.current?.scrollLeft ?? 0 };
  }
  function move(event: PointerEvent) {
    const g = gesture.current;
    if (!g || !project) return;
    const track = project.tracks.find(item => item.id === g.track);
    if (track?.kind === "video" && g.mode === "move") {
      if (!g.reorder && Math.hypot(event.clientX - g.x, event.clientY - g.y) < 5) return;
      if (!g.reorder) {
        const originalIndex = sortedClips(track).findIndex(clip => clip.id === g.clip.id);
        g.reorder = { index: originalIndex, originalIndex, scroll: scroller.current?.scrollLeft ?? 0 };
        if (scroller.current) scroller.current.scrollLeft = 0;
      }
      const node = scroller.current;
      if (node) {
        const rect = node.getBoundingClientRect();
        if (event.clientX > rect.right - 36) node.scrollLeft += 16;
        if (event.clientX < rect.left + 116) node.scrollLeft = Math.max(0, node.scrollLeft - 16);
        g.reorder.index = Math.abs(event.clientX - g.x) <= 8 ? g.reorder.originalIndex : Math.max(0, Math.min(track.clips.length - 1,
          Math.floor((event.clientX - rect.left - 80 + node.scrollLeft) / 48)));
      }
      setReorder({ track: track.id, clip: g.clip.id, index: g.reorder.index, x: event.clientX, y: event.clientY });
      return;
    }
    const points = [
      { time: 0, priority: 0 },
      { time: useReel.getState().playhead, priority: 2 },
      ...project.tracks.flatMap((t) =>
        t.clips
          .filter((c) => c.id !== g.clip.id)
          .flatMap((c) => [{ time: c.start, priority: t.kind === "video" ? 0 : 1 }, { time: c.start + c.duration, priority: t.kind === "video" ? 0 : 1 }]),
      ),
    ];
    const target =
      g.clip.start +
      (g.mode === "right" ? g.clip.duration : 0) +
      (event.clientX - g.x + (scroller.current?.scrollLeft ?? 0) - g.scroll) / zoom;
    const result = snapClip({ clip: g.clip, mode: g.mode, target, points, zoom, fps: project.fps,
      held: g.snap, disabled: event.altKey,
      sourceDuration: project.assets.find((a) => a.id === g.clip.assetId && a.kind !== "image")?.duration });
    g.next = result.clip; g.snap = result.snap;
    setSnapGuide(result.snap?.time ?? null);
    setDraft(g.next);
  }
  function end(cancelled = false) {
    const g = gesture.current;
    suppressClick.current = !!g?.reorder || !!g && JSON.stringify(g.next) !== JSON.stringify(g.clip);
    cancelled ||= !!g && useReel.getState().project !== g.origin;
    if (g?.reorder) {
      if (!cancelled && g.reorder.index !== g.reorder.originalIndex)
        useReel.getState().reorderVideo(g.track, g.clip.id, g.reorder.index);
      if (scroller.current) scroller.current.scrollLeft = g.reorder.scroll;
    } else if (g && !cancelled && JSON.stringify(g.next) !== JSON.stringify(g.clip))
      state.updateClip(g.track, g.clip.id, g.next);
    gesture.current = null;
    setDraft(null);
    setReorder(null);
    setSnapGuide(null);
  }
  return (
    <section
      aria-label="Timeline"
      tabIndex={0}
      onKeyDownCapture={event => { if (event.key === "Escape" && gesture.current) { event.preventDefault(); event.stopPropagation(); end(true); } }}
      className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden bg-background"
    >
      <div className="sticky top-0 z-20 flex shrink-0 flex-wrap items-center gap-2 border-b border-border bg-background px-3 py-1.5">
        <ClipActions trackId={selectedTrack?.id} clip={selected} />
        <div className="flex w-28 items-center gap-2 sm:w-40">
          <span className="text-xs">Zoom</span>
          <Slider
            aria-label="Zoom timeline"
            min={20}
            max={160}
            value={zoom}
            onValueChange={(v) => setZoom(Array.isArray(v) ? v[0] : v)}
          />
        </div>
        {media.busy && !state.playing && !preparingMedia && <span role="status" aria-label="Menyiapkan tampilan media" title="Menyiapkan tampilan media"><LoaderCircle className="size-3 text-muted-foreground motion-safe:animate-spin" /></span>}
        {media.error && <>
          <p role="status" className="text-xs text-muted-foreground">{media.error}</p>
          <Button size="sm" variant="ghost" onClick={media.retry}>Coba lagi</Button>
        </>}
      </div>
      <div ref={scroller} className="min-h-0 overflow-auto overscroll-contain" aria-label="Area gulir timeline" onScroll={event =>
        setViewport({ left: event.currentTarget.scrollLeft, width: event.currentTarget.clientWidth })}>
        <div className="relative" style={{ width: reorder ? Math.max(viewport.width, (project.tracks.find(track => track.id === reorder.track)?.clips.length ?? 0) * 48 + 80) : length * zoom + 80 }}>
          <div className="sticky top-0 z-20 h-6 border-b border-border bg-background">
            <div aria-hidden="true" className="sticky left-0 z-20 h-6 w-20 bg-background" />
            <div className="absolute inset-0"><TimelineRuler zoom={zoom} length={length} duration={timelineDuration(project)} fps={project.fps} from={from} to={to} /></div>
          </div>
          {[...displayTracks].sort((a, b) => ({ text: 0, element: 1, video: 2, audio: 3 })[a.kind] - ({ text: 0, element: 1, video: 2, audio: 3 })[b.kind]).map((track) => (
            <div key={track.id} role="group" aria-label={`Track ${track.name}`} className="flex border-t border-border" style={{ height: (laneCounts.get(track.id) ?? 1) * (track.kind === "text" || track.kind === "element" ? 30 : 44) }}>
              <span className="sticky left-0 z-10 flex w-20 shrink-0 items-center gap-1.5 bg-background px-3 py-1 text-xs">
                {track.kind === "video" ? <Film className="size-3" /> : track.kind === "audio" ? <Music className="size-3" /> : track.kind === "text" ? <Type className="size-3" /> : <Shapes className="size-3" />}{track.name}</span>
              <div className={cn("relative flex-1 cursor-grab bg-muted/30 active:cursor-grabbing", reorder?.track === track.id && "overflow-hidden")}
                onPointerDown={event => {
                  if (event.target !== event.currentTarget || event.pointerType === "touch" || !scroller.current || (event.button !== 0 && event.button !== 1)) return;
                  event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId);
                  pan.current = { x: event.clientX, left: scroller.current.scrollLeft };
                }}
                onPointerMove={event => { if (pan.current && scroller.current) scroller.current.scrollLeft = pan.current.left + pan.current.x - event.clientX; }}
                onPointerUp={() => { pan.current = null; }}
                onPointerCancel={() => { pan.current = null; }}>
                {reorder?.track === track.id && <div aria-label="Urutan video" className="pointer-events-none absolute inset-y-0 left-0 w-full">
                  {(() => {
                    const clips = sortedClips(track), active = clips.find(clip => clip.id === reorder.clip);
                    if (!active) return null;
                    const others = clips.filter(clip => clip.id !== reorder.clip); others.splice(reorder.index, 0, active);
                    return others.map((clip, index) => {
                      const resource = clip.assetId ? media.resources.get(clip.assetId) : undefined;
                      const cover = resource ? resource.urls[thumbnailIndex(resource.data.thumbnails.map(frame => frame.time), clipVideoTime(clip, 0))] : undefined;
                      return <div key={clip.id} data-reel-order={clip.id} data-drop-slot={clip.id === reorder.clip || undefined} className={cn("absolute top-0.5 flex size-10 items-center justify-center overflow-hidden rounded-sm border border-border bg-secondary transition-[left] duration-150 motion-reduce:transition-none", clip.id === reorder.clip && "border-dashed border-primary bg-primary/10")} style={{ left: index * 48 }}>
                        {clip.id !== reorder.clip && <>{cover ? <img src={cover} alt="" draggable={false} className="size-full object-cover" /> : <Film className="size-4" />}
                        <span className="absolute bottom-0 left-0 bg-background/90 px-1 text-xs">{index + 1}</span></>}
                      </div>;
                    });
                  })()}
                </div>}
                {track.clips.map((original) => {
                  const clip = track.kind !== "video" && draft?.id === original.id ? draft : original;
                  return (
                    <div
                      key={clip.id}
                      className={cn(
                        "absolute flex touch-none items-center overflow-hidden rounded-sm border border-border bg-secondary",
                        state.selectedClipId === clip.id &&
                          "ring-2 ring-primary",
                      )}
                      style={{
                        top: (lanes.get(clip.id) ?? 0) * (track.kind === "text" || track.kind === "element" ? 30 : 44) + (track.kind === "text" || track.kind === "element" ? 3 : 4),
                        height: track.kind === "text" || track.kind === "element" ? 24 : 36,
                        opacity: reorder?.track === track.id ? 0 : 1,
                        left: clip.start * zoom,
                        width: Math.max(1, clip.duration * zoom),
                      }}
                    >
                      {clip.assetId && <ClipMedia clip={clip} resource={media.resources.get(clip.assetId)}
                        zoom={zoom} from={from} to={to} muted={track.muted || track.hidden} />}
                      {clip.transitionIn && <span className="pointer-events-none absolute inset-y-0 left-0 border-r border-primary bg-primary/15"
                        style={{ width: Math.min(clip.duration / 2, clip.transitionIn.duration) * zoom }} title="Transisi"><Blend className="size-3" /></span>}
                      {clip.duration * zoom >= 36 && (
                        <button
                          aria-label="Trim awal"
                          className="relative h-full w-3 shrink-0 cursor-ew-resize bg-primary/30"
                          onPointerDown={(e) =>
                            begin(e, clip, track.id, "left")
                          }
                          onPointerMove={move}
                          onPointerUp={() => end()}
                          onPointerCancel={() => end(true)}
                          onFocus={() => state.setSelectedClip(clip.id)}
                          onKeyDown={(event) => {
                            if (
                              event.key !== "ArrowLeft" &&
                              event.key !== "ArrowRight"
                            )
                              return;
                            event.preventDefault();
                            event.stopPropagation();
                            state.updateClip(
                              track.id,
                              clip.id,
                              editClip(
                                clip,
                                "left",
                                clip.start +
                                  (event.key === "ArrowLeft" ? -1 : 1) /
                                    project.fps,
                                project.assets.find(
                                  (a) => a.id === clip.assetId && a.kind !== "image",
                                )?.duration,
                              ),
                            );
                          }}
                        />
                      )}
                      <button
                        data-reel-clip
                        className="relative h-full min-w-0 flex-1 cursor-grab truncate px-1 text-xs"
                        aria-label={`Pilih klip ${clipLabel(clip, project)}`}
                        onClick={() => {
                          if (suppressClick.current) { suppressClick.current = false; return; }
                          const { playhead } = useReel.getState();
                          state.setPlaying(false);
                          state.setSelectedClip(clip.id);
                          if (playhead < clip.start || playhead >= clip.start + clip.duration) {
                            state.setPlayhead(clip.start);
                          }
                          onInspect?.();
                        }}
                        onFocus={() => state.setSelectedClip(clip.id)}
                        onPointerDown={(e) => begin(e, clip, track.id, "move")}
                        onPointerMove={move}
                        onPointerUp={() => end()}
                        onPointerCancel={() => end(true)}
                        onKeyDown={(e) => {
                          if (e.key === "Escape") { end(true); return; }
                          if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
                            e.preventDefault();
                            if (track.kind === "video") {
                              const index = sortedClips(track).findIndex(item => item.id === clip.id);
                              useReel.getState().reorderVideo(track.id, clip.id, index + (e.key === "ArrowLeft" ? -1 : 1));
                              return;
                            }
                            state.updateClip(track.id, clip.id, {
                              start: Math.max(
                                0,
                                clip.start +
                                  (e.key === "ArrowLeft" ? -1 : 1) /
                                    project.fps,
                              ),
                            });
                          }
                        }}
                      >
                        <span className="absolute inset-x-0 top-0 truncate bg-secondary/90 px-1 text-left">{clipLabel(clip, project)}</span>
                      </button>
                      {clip.duration * zoom >= 36 && (
                        <button
                          aria-label="Trim akhir"
                          className="relative h-full w-3 shrink-0 cursor-ew-resize bg-primary/30"
                          onPointerDown={(e) =>
                            begin(e, clip, track.id, "right")
                          }
                          onPointerMove={move}
                          onPointerUp={() => end()}
                          onPointerCancel={() => end(true)}
                          onFocus={() => state.setSelectedClip(clip.id)}
                          onKeyDown={(event) => {
                            if (
                              event.key !== "ArrowLeft" &&
                              event.key !== "ArrowRight"
                            )
                              return;
                            event.preventDefault();
                            event.stopPropagation();
                            state.updateClip(
                              track.id,
                              clip.id,
                              editClip(
                                clip,
                                "right",
                                clip.start +
                                  clip.duration +
                                  (event.key === "ArrowLeft" ? -1 : 1) /
                                    project.fps,
                                project.assets.find(
                                  (a) => a.id === clip.assetId && a.kind !== "image",
                                )?.duration,
                              ),
                            );
                          }}
                        />
                      )}
                    </div>
                  );
                })}
                {!reorder && track.kind === "video" && sortedClips(track).slice(1).map(clip => <Button key={`transition-${clip.id}`} size="icon-xs" variant={clip.transitionIn ? "default" : "outline"}
                  className="absolute top-1/2 z-10 -translate-x-1/2 -translate-y-1/2" style={{ left: (clip.start + (clip.transitionIn?.duration ?? 0) / 2) * zoom }}
                  aria-label={`Transisi ke ${clipLabel(clip, project)}`} title="Atur transisi"
                  onClick={() => { state.setPlaying(false); state.setSelectedClip(clip.id); onTransition?.(); }}><Blend /></Button>)}
              </div>
            </div>
          ))}
          {!reorder && <Playhead zoom={zoom} />}
          {snapGuide !== null && <div data-reel-snap={snapGuide} role="status" aria-label={`Menempel pada batas ${snapGuide.toFixed(2)} detik`}
            className="pointer-events-none absolute inset-y-0 z-30 w-px bg-primary" style={{ left: 80 + snapGuide * zoom }}>
            <span className="absolute top-6 left-1 whitespace-nowrap bg-primary px-1 text-xs text-primary-foreground">{snapGuide.toFixed(2)} dtk</span>
          </div>}
        </div>
      </div>
      {reorder && createPortal((() => {
        const clip = project.tracks.find(track => track.id === reorder.track)?.clips.find(item => item.id === reorder.clip);
        const resource = clip?.assetId ? media.resources.get(clip.assetId) : undefined;
        const cover = resource && clip ? resource.urls[thumbnailIndex(resource.data.thumbnails.map(frame => frame.time), clipVideoTime(clip, 0))] : undefined;
        return <div data-reel-drag-preview aria-hidden="true" className="pointer-events-none fixed z-50 flex size-12 items-center justify-center overflow-hidden rounded-sm border border-primary bg-secondary shadow-xl ring-2 ring-primary" style={{ left: reorder.x - 24, top: reorder.y - 56 }}>
          {cover ? <img src={cover} alt="" draggable={false} className="size-full object-cover" /> : <Film className="size-4" />}
        </div>;
      })(), document.body)}
    </section>
  );
}
