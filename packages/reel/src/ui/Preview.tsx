import { useEffect, useRef, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { Button } from "@evetry/ui/components/ui/button";
import { Slider } from "@evetry/ui/components/ui/slider";
import { Toggle } from "@evetry/ui/components/ui/toggle";
import { timelineDuration, type ReelProject } from "@evetry/core/reel-document";
import { useReel } from "../store/use-reel";
import { PlaybackClock } from "../engine/clock";
import {
  PreviewMediaPool,
  PREVIEW_MAX_DIMENSION,
} from "../engine/preview-media";
import { renderFrame } from "../engine/renderer";
import { AudioPreview, audioSourceKey } from "../engine/audio-preview";
import type { usePreviewProxies } from "./use-preview-proxies";
import { Play, Pause, SkipBack, SkipForward, Film, Shapes, Type, Repeat2, Maximize, Minimize } from "lucide-react";
import { Empty, EmptyHeader, EmptyTitle, EmptyDescription } from "@evetry/ui/components/ui/empty";
import { attachCanvasEditing, drawCanvasSelection } from "../engine/canvas-editing";

function PlaybackControls({ preparing, expanded, toggleFullscreen }: { preparing: boolean; expanded: boolean; toggleFullscreen: () => void }) {
  const { project, playhead, playing, looping, setPlaying, setPlayhead, setLooping } = useReel(
    useShallow((s) => ({
      project: s.project,
      playhead: s.playhead,
      playing: s.playing,
      looping: s.looping,
      setPlaying: s.setPlaying,
      setPlayhead: s.setPlayhead,
      setLooping: s.setLooping,
    })),
  );
  if (!project) return null;
  const duration = timelineDuration(project);
  return (
    <div className="flex items-center gap-1.5 sm:gap-3">
      <Button size="icon-sm" variant="ghost" aria-label="Ke awal" title="Ke awal" disabled={!duration || preparing}
        onClick={() => { setPlaying(false); setPlayhead(0); }}><SkipBack /></Button>
      <Button
        size="icon-sm"
        aria-label={playing ? "Jeda" : "Putar"}
        title={playing ? "Jeda (Spasi)" : "Putar (Spasi)"}
        disabled={!duration || preparing}
        onClick={() => setPlaying(!playing)}
      >
        {playing ? <Pause /> : <Play />}
      </Button>
      <Button size="icon-sm" variant="ghost" aria-label="Ke akhir" title="Ke akhir" disabled={!duration || preparing}
        onClick={() => { setPlaying(false); setPlayhead(duration); }}><SkipForward /></Button>
      <Toggle size="sm" aria-label="Putar berulang" title="Putar berulang" pressed={looping} onPressedChange={setLooping}
        className="min-h-11 min-w-11 shrink-0 sm:min-h-0 sm:min-w-0"><Repeat2 /></Toggle>
      <Slider
        aria-label="Posisi pemutaran"
        min={0}
        max={Math.max(duration, 0.01)}
        step={1 / project.fps}
        value={playhead}
        onValueChange={(value) =>
          setPlayhead(Array.isArray(value) ? value[0] : value)
        }
      />
      <output className="shrink-0 text-xs tabular-nums" aria-label={`${playhead.toFixed(2)} dari ${duration.toFixed(2)} detik`} title={`${playhead.toFixed(2)} / ${duration.toFixed(2)} dtk`}>
        {playhead.toFixed(2)}<span className="hidden sm:inline"> / {duration.toFixed(2)} dtk</span>
      </output>
      <Button size="icon-sm" variant="ghost" className="min-h-11 min-w-11 shrink-0 sm:min-h-0 sm:min-w-0"
        aria-label={expanded ? "Keluar layar penuh" : "Layar penuh"} title={expanded ? "Keluar layar penuh" : "Layar penuh"}
        disabled={!duration && !expanded} onClick={toggleFullscreen}>{expanded ? <Minimize /> : <Maximize />}</Button>
    </div>
  );
}

export function Preview({ proxies, onSelect, onAdd }: { proxies: ReturnType<typeof usePreviewProxies>; onSelect: () => void; onAdd: (kind: string) => void }) {
  const project = useReel((s) => s.project);
  const canvas = useRef<HTMLCanvasElement>(null);
  const surface = useRef<HTMLElement>(null);
  const [expanded, setExpanded] = useState(false);
  const redraw = useRef<(() => void) | null>(null);
  useEffect(() => {
    const section = surface.current;
    if (!section) return;
    const sync = () => setExpanded(document.fullscreenElement === section || section.hasAttribute("popover"));
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && section.hasAttribute("popover")) section.hidePopover();
    };
    const popoverChanged = () => {
      if (!section.matches(":popover-open")) section.removeAttribute("popover");
      sync();
    };
    document.addEventListener("fullscreenchange", sync);
    section.addEventListener("toggle", popoverChanged);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("fullscreenchange", sync);
      section.removeEventListener("toggle", popoverChanged);
      document.removeEventListener("keydown", escape);
    };
  }, [project?.id]);
  useEffect(() => { redraw.current?.(); }, [expanded]);
  const toggleFullscreen = async () => {
    const section = surface.current;
    if (!section) return;
    if (document.fullscreenElement === section) { await document.exitFullscreen(); return; }
    if (section.hasAttribute("popover")) { section.hidePopover(); return; }
    try {
      await section.requestFullscreen();
    } catch {
      if (!section.isConnected) return;
      if (!section.showPopover) { setError("Layar penuh tidak tersedia di browser ini."); return; }
      section.setAttribute("popover", "manual");
      section.showPopover();
    }
  };
  const [error, setError] = useState("");
  const [buffering, setBuffering] = useState(false);
  const select = useRef(onSelect); select.current = onSelect;
  useEffect(() => {
    if (!proxies.busy) return;
    useReel.getState().setPlaying(false);
    return useReel.subscribe((state) => {
      if (state.playing) state.setPlaying(false);
    });
  }, [proxies.busy]);
  useEffect(() => {
    if (!project || proxies.busy) {
      setBuffering(false);
      setError("");
      return;
    }
    const projectId = project.id;
    const pool = new PreviewMediaPool();
    const working = document.createElement("canvas");
    const sample = () => useReel.getState().setPlaying(false);
    window.addEventListener("color-sampling-start", sample);
    let draftProject: ReelProject | null = null;
    let stopped = false,
      busy = false,
      requested = false,
      publishing = false;
    let epoch = 0,
      playRequest = 0,
      lastFrame = -1,
      started = false;
    let sourceKey = audioSourceKey(project);
    let paintedFrame = -1,
      paintedEpoch = -1;
    let paintedDocument: ReelProject | null = null;
    const fail = (message: string) => {
      if (stopped) return;
      setError(message);
      useReel.getState().setPlaying(false);
    };
    const audio = new AudioPreview(pool, fail);
    const publish = (time: number) => {
      publishing = true;
      try {
        useReel.getState().setPlayhead(time);
      } finally {
        publishing = false;
      }
    };
    const clock = new PlaybackClock(
      (time, ended) => {
        const state = useReel.getState();
        if (ended && state.playing && state.looping && state.project && timelineDuration(state.project) > 0) {
          publish(0);
          start();
          return;
        }
        const frame = Math.floor(time * (state.project?.fps ?? 30));
        if (lastFrame !== frame || ended) {
          lastFrame = frame;
          publish(time);
        } else requestFrame();
        if (ended) useReel.getState().setPlaying(false);
      },
      () => {
        const p = useReel.getState().project;
        return p ? timelineDuration(p) : 0;
      },
      () => audio.time,
    );

    const requestFrame = () => {
      requested = true;
      if (busy || stopped) return;
      busy = true;
      void (async () => {
        try {
          while (requested && !stopped) {
            requested = false;
            const state = useReel.getState(),
              version = epoch;
            if (!state.project || state.project.id !== projectId) break;
            const document = draftProject ?? state.project;
            const time =
              state.playing && started
                ? Math.min(audio.time, timelineDuration(state.project))
                : state.playhead;
            const frameIndex = Math.floor(time * state.project.fps);
            if (
              state.playing &&
              started &&
              paintedFrame === frameIndex &&
              paintedEpoch === epoch &&
              paintedDocument === state.project
            )
              continue;
            try {
              await pool.prepare(document, time);
              if (
                stopped ||
                version !== epoch ||
                state.project !== useReel.getState().project
              )
                continue;
              await renderFrame(
                working,
                document,
                time,
                pool,
                PREVIEW_MAX_DIMENSION,
              );
              if (
                stopped ||
                version !== epoch ||
                state.project !== useReel.getState().project ||
                !canvas.current
              )
                continue;
              const visible = canvas.current;
              if (visible.width !== working.width)
                visible.width = working.width;
              if (visible.height !== working.height)
                visible.height = working.height;
              visible.getContext("2d")?.drawImage(working, 0, 0);
              if (!state.playing && !surface.current?.hasAttribute("data-preview-expanded"))
                drawCanvasSelection(visible, document, state.selectedClipId, time);
              paintedFrame = frameIndex;
              paintedEpoch = version;
              paintedDocument = state.project;
            } catch (error) {
              if (!stopped && version === epoch)
                fail(error instanceof Error ? error.message : "Preview gagal.");
            }
          }
        } finally {
          busy = false;
        }
      })();
    };
    const start = () => {
      const state = useReel.getState();
      if (!state.project || state.project.id !== projectId) {
        playRequest++;
        clock.pause();
        audio.pause();
        started = false;
        return;
      }
      const document = state.project;
      const time =
        state.playhead >= timelineDuration(document) ? 0 : state.playhead;
      const token = ++playRequest;
      epoch++;
      clock.pause();
      audio.pause();
      lastFrame = -1;
      started = false;
      setError("");
      setBuffering(true);
      if (time !== state.playhead) publish(time);
      // Unlock Web Audio in the original click/key event; decoding may finish later.
      let unlocked: Promise<void>;
      try {
        unlocked = audio.unlock();
      } catch (error) {
        fail(
          error instanceof Error ? error.message : "Audio tidak dapat dimulai.",
        );
        return;
      }
      void (async () => {
        try {
          await Promise.all([unlocked, pool.prepare(document, time)]);
          if (stopped || token !== playRequest || !useReel.getState().playing)
            return;
          const ready = await audio.start(
            useReel.getState().project ?? document,
            time,
          );
          if (
            !ready ||
            stopped ||
            token !== playRequest ||
            !useReel.getState().playing
          )
            return;
          setBuffering(false);
          started = true;
          clock.play(time);
          requestFrame();
        } catch (error) {
          if (!stopped && token === playRequest)
            fail(
              error instanceof Error
                ? error.message
                : "Pemutaran tidak dapat dimulai.",
            );
        }
      })();
    };
    const unsubscribe = useReel.subscribe((state, previous) => {
      if (!state.project || state.project.id !== projectId) {
        playRequest++;
        clock.pause();
        audio.pause();
        started = false;
        return;
      }
      const edited = state.project !== previous.project;
      const seek = state.playhead !== previous.playhead && !publishing;
      const selectionChanged = state.selectedClipId !== previous.selectedClipId;
      const source = edited ? audioSourceKey(state.project) : sourceKey;
      const sourceChanged = source !== sourceKey;
      sourceKey = source;
      if (edited || seek || selectionChanged) {
        epoch++;
        setError("");
      }
      if (state.playing && (!previous.playing || seek || sourceChanged))
        start();
      if (!state.playing && previous.playing) {
        playRequest++;
        clock.pause();
        const time = audio.time;
        const wasStarted = started;
        started = false;
        audio.pause();
        setBuffering(false);
        if (!publishing && wasStarted) publish(time);
      }
      if (state.playing) audio.sync(state.project, state.playhead);
      if (edited) draftProject = null;
      if (edited || state.playhead !== previous.playhead || state.selectedClipId !== previous.selectedClipId) requestFrame();
    });
    redraw.current = () => { epoch++; requestFrame(); };
    const detach = canvas.current ? attachCanvasEditing(canvas.current, document => {
      draftProject = document; epoch++; requestFrame();
    }, () => select.current()) : () => {};
    setError("");
    setBuffering(false);
    requestFrame();
    if (useReel.getState().playing) start();
    return () => {
      stopped = true;
      redraw.current = null;
      playRequest++;
      epoch++;
      unsubscribe();
      detach();
      window.removeEventListener("color-sampling-start", sample);
      clock.pause();
      audio.dispose();
      pool.dispose();
    };
  }, [project?.id, proxies.revision, proxies.busy]);
  if (!project) return null;
  return (
    <section
      ref={surface} data-preview-expanded={expanded || undefined}
      className={expanded ? "fixed inset-0 m-0 flex h-dvh w-screen max-w-none flex-col gap-3 border-0 bg-background p-3 text-foreground" : "flex min-h-0 flex-1 flex-col gap-3 p-3"}
      aria-label="Preview"
    >
      <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-muted/40" style={expanded ? { containerType: "size" } : undefined}>
        <canvas
          ref={canvas}
          tabIndex={expanded ? -1 : 0}
          aria-label="Pratinjau komposisi"
          className="max-h-full max-w-full touch-none object-contain"
          style={{ aspectRatio: `${project.width}/${project.height}`,
            ...(expanded && { width: `min(100cqw, ${100 * project.width / project.height}cqh)`, pointerEvents: "none" }) }}
        />
        {timelineDuration(project) === 0 && <div className="absolute inset-0 flex items-center justify-center bg-background/95">
          <Empty><EmptyHeader><EmptyTitle>Belum ada klip</EmptyTitle><EmptyDescription>Tambahkan media, teks, atau elemen.</EmptyDescription></EmptyHeader>
            <div className="flex flex-wrap justify-center gap-2"><Button onClick={() => onAdd("media")}><Film data-icon="inline-start" />Media</Button>
              <Button variant="outline" onClick={() => onAdd("element")}><Shapes data-icon="inline-start" />Elemen</Button>
              <Button variant="outline" onClick={() => onAdd("text")}><Type data-icon="inline-start" />Teks</Button></div>
          </Empty></div>}
        {buffering && (
          <div className="pointer-events-none absolute bottom-3 left-3 bg-background/90 px-2 py-1 text-xs text-muted-foreground" role="status">
            Menyiapkan pemutaran…
          </div>
        )}
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {!expanded && proxies.assets.length > 0 && (
        <div className="flex max-h-28 flex-col gap-2 overflow-y-auto">
          {proxies.assets.map((asset) => {
            const status = proxies.states[asset.id];
            if (!status) return null;
            const busy = ["checking", "queued", "working"].includes(status.phase);
            const label = status.phase === "ready"
              ? "Preview ringan siap"
              : status.phase === "working"
                ? `Menyiapkan preview ringan ${status.progress}%`
                : status.phase === "error"
                  ? `Preview asli · ${status.message}`
                  : status.phase === "cancelled"
                    ? "Preview asli"
                    : "Menunggu preview ringan…";
            return (
              <div key={asset.id} className="flex min-w-0 items-center gap-2">
                <div className="min-w-0 flex-1 text-xs text-muted-foreground">
                  <p className="truncate" title={asset.name}>{asset.name}</p>
                  <p className="break-words" role="status">{label}</p>
                </div>
                {status.phase !== "ready" && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => busy ? proxies.cancel(asset.id) : proxies.retry(asset.id)}
                  >
                    {busy ? "Batalkan" : "Coba lagi"}
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      )}
      <PlaybackControls preparing={proxies.busy} expanded={expanded} toggleFullscreen={toggleFullscreen} />
    </section>
  );
}
