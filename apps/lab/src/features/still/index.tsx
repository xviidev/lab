import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Download, Film, FolderOpen, Pause, Play, SkipBack, SkipForward } from "lucide-react";
import { Link } from "@tanstack/react-router";
import type { VideoSample } from "mediabunny";
import { Badge } from "@evetry/ui/components/ui/badge";
import { Alert, AlertDescription } from "@evetry/ui/components/ui/alert";
import { Button } from "@evetry/ui/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@evetry/ui/components/ui/empty";
import { StillTimeline } from "./timeline";
import { frameAtTime, frameDecodeTime, localVideoInput, readVideo, timeLabel, VideoReadError } from "./video";

type Video = Awaited<ReturnType<typeof readVideo>>;

export function Still() {
  const picker = useRef<HTMLInputElement>(null);
  const [source, setSource] = useState<{ file: File; id: number }>();
  const open = () => picker.current?.click();

  return (
    <main className="still-workspace flex min-w-0 flex-1 flex-col" aria-label="Editor Still">
      <header className="editor-commandbar">
        <Button variant="ghost" size="icon" render={<Link to="/" />} nativeButton={false} aria-label="Kembali ke Lab"><ArrowLeft /></Button>
        <div className="min-w-0 flex-1 px-2">
          <h1 className="text-base tracking-normal">Still</h1>
          {source && <p className="truncate text-xs text-muted-foreground" title={source.file.name}>{source.file.name}</p>}
        </div>
        {source && <Button variant="outline" onClick={open}><FolderOpen data-icon="inline-start" /> Ganti video</Button>}
      </header>
      <input
        ref={picker}
        type="file"
        hidden
        accept=".mp4,.m4v,.mov,.webm,.mkv"
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          if (file) setSource(previous => ({ file, id: (previous?.id ?? 0) + 1 }));
          event.currentTarget.value = "";
        }}
      />
      {source ? <StillSession key={source.id} file={source.file} /> : (
        <div className="grid flex-1 place-items-center bg-muted p-4">
          <Empty className="max-w-md">
            <EmptyHeader>
              <EmptyMedia variant="icon"><Film /></EmptyMedia>
              <EmptyTitle>Pilih video</EmptyTitle>
              <EmptyDescription>MP4, M4V, MOV, WebM, atau MKV</EmptyDescription>
            </EmptyHeader>
            <Button onClick={open}><FolderOpen data-icon="inline-start" /> Buka video</Button>
          </Empty>
        </div>
      )}
    </main>
  );
}

function StillSession({ file }: { file: File }) {
  const [video, setVideo] = useState<Video>();
  const [error, setError] = useState("");
  const [url, setUrl] = useState("");

  useEffect(() => {
    const input = localVideoInput(file);
    const objectUrl = URL.createObjectURL(file);
    let active = true;
    let opened: Video | undefined;
    setUrl(objectUrl);
    void readVideo(input).then(
      (result) => {
        opened = result;
        if (active) setVideo(result);
        else void result.preview.dispose();
      },
      (reason: unknown) => {
        if (active) setError(reason instanceof VideoReadError
          ? reason.message
          : "Video gagal dibuka. Coba berkas MP4, MOV, WebM, atau MKV yang valid.");
      },
    );
    return () => {
      active = false;
      input.dispose();
      void opened?.preview.dispose();
      URL.revokeObjectURL(objectUrl);
    };
  }, [file]);

  if (error) return <div className="p-4"><Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert></div>;
  if (!video) return <p role="status" className="p-4 text-sm text-muted-foreground">Membaca bingkai video…</p>;
  return <FramePicker fileName={file.name} video={video} url={url} />;
}

function FramePicker({ fileName, video, url }: { fileName: string; video: Video; url: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const displayed = useRef<VideoSample | null>(null);
  const player = useRef<HTMLVideoElement>(null);
  const playRequest = useRef(0);
  const presentedTime = useRef<number | null>(null);
  const scrubDecodeAt = useRef(-Infinity);
  const scrubDecodeTimer = useRef<number | undefined>(undefined);
  const [index, setIndex] = useState(0);
  const [rendered, setRendered] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [playTime, setPlayTime] = useState(0);
  const [playbackReady, setPlaybackReady] = useState(false);
  const [scrubTime, setScrubTime] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const { timestamps, preview, width, height, previewWidth, previewHeight, duration } = video;
  const last = timestamps.length - 1;
  const timestamp = timestamps[index];
  const elapsed = timestamp - timestamps[0];
  const frameReady = rendered === index;
  const position = playing ? Math.min(playTime, duration) : scrubTime ?? elapsed;
  const activeIndex = playing || scrubTime !== null ? frameAtTime(timestamps, timestamps[0] + position) : index;

  useEffect(() => {
    if (playing || rendered === index) return;
    let active = true;
    void preview.at(frameDecodeTime(timestamps, index)).then((frame) => {
      if (!active) return;
      const surface = canvas.current;
      if (!frame || !surface || Math.abs(frame.timestamp - timestamp) > 0.000001)
        throw new Error("Bingkai ini tidak dapat ditampilkan.");
      const context = surface.getContext("2d");
      if (!context) throw new Error("Pratinjau tidak tersedia.");
      context.clearRect(0, 0, previewWidth, previewHeight);
      frame.draw(context, 0, 0, previewWidth, previewHeight);
      const snapshot = frame.clone();
      displayed.current?.close();
      displayed.current = snapshot;
      setRendered(index);
    }).catch(() => {
      if (active) setError("Bingkai ini tidak dapat ditampilkan. Coba bingkai lain.");
    });
    return () => { active = false; };
  }, [index, playing, preview, previewHeight, previewWidth, rendered, timestamp, timestamps]);

  useEffect(() => {
    const element = player.current;
    return () => {
      playRequest.current += 1;
      element?.pause();
      window.clearTimeout(scrubDecodeTimer.current);
      displayed.current?.close();
      displayed.current = null;
    };
  }, []);

  useEffect(() => {
    const element = player.current;
    if (!playing || !element?.requestVideoFrameCallback) return;
    let callback: number;
    const update: VideoFrameRequestCallback = (_, frame) => {
      presentedTime.current = frame.mediaTime;
      setPlayTime(frame.mediaTime);
      callback = element.requestVideoFrameCallback(update);
    };
    callback = element.requestVideoFrameCallback(update);
    return () => element.cancelVideoFrameCallback(callback);
  }, [playing]);

  function seek(next: number, scrubPosition: number | null = null) {
    if (playing) {
      playRequest.current += 1;
      player.current?.pause();
    }
    setPlaying(false);
    setScrubTime(scrubPosition);
    setError("");
    window.clearTimeout(scrubDecodeTimer.current);
    const target = Math.max(0, Math.min(next, last));
    if (scrubPosition !== null) {
      const now = performance.now();
      // Let nearby adjustments update the canvas while a distant sweep waits
      // for the pointer to settle. The playhead still follows every paint.
      if (Math.abs(timestamps[target] - timestamp) > 0.2) {
        scrubDecodeTimer.current = window.setTimeout(() => setIndex(target), 85);
        return;
      }
      if (now - scrubDecodeAt.current < 65) return;
      scrubDecodeAt.current = now;
    } else {
      scrubDecodeAt.current = -Infinity;
    }
    setIndex(target);
  }

  function scrub(position: number, dragging: boolean) {
    seek(frameAtTime(timestamps, timestamps[0] + position), dragging ? position : null);
  }

  function pauseAtCurrentFrame() {
    const time = presentedTime.current ?? player.current?.currentTime ?? elapsed;
    seek(frameAtTime(timestamps, timestamps[0] + time));
  }

  function togglePlayback() {
    if (playing) {
      pauseAtCurrentFrame();
      return;
    }
    const element = player.current;
    if (!element || !playbackReady) return;
    const request = ++playRequest.current;
    const start = index === last ? 0 : elapsed;
    presentedTime.current = null;
    window.clearTimeout(scrubDecodeTimer.current);
    setScrubTime(null);
    element.currentTime = start;
    setPlayTime(start);
    setError("");
    setPlaying(true);
    void element.play().catch(() => {
      if (request !== playRequest.current) return;
      setPlaying(false);
      setError("Video gagal diputar. Gunakan garis waktu untuk memilih bingkai.");
    });
  }

  async function save() {
    const frame = displayed.current;
    if (!frame || !frameReady || playing || scrubTime !== null || saving) return;
    setSaving(true);
    setError("");
    const stem = fileName.replace(/\.[^.]+$/, "") || "still";
    try {
      const surface = typeof OffscreenCanvas !== "undefined"
        ? new OffscreenCanvas(width, height)
        : Object.assign(document.createElement("canvas"), { width, height });
      const context = surface.getContext("2d");
      if (!context) throw new Error("PNG tidak tersedia.");
      frame.draw(context, 0, 0, width, height);
      const blob = "convertToBlob" in surface
        ? await surface.convertToBlob({ type: "image/png" })
        : await new Promise<Blob | null>(resolve => surface.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("PNG tidak tersedia.");
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = `${stem}-${index + 1}.png`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 2000);
    } catch {
      setError("PNG gagal dibuat. Coba lagi.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col" aria-label="Pemilih bingkai">
      <div className="editor-canvas-toolbar shrink-0">
        <span>Pratinjau</span>
        <Badge variant="outline">{width} × {height} px</Badge>
      </div>
      <div className="relative min-h-32 flex-1 bg-muted">
        <div className="absolute inset-0 flex items-center justify-center p-3 sm:p-5">
          <video
            ref={player}
            src={url}
            preload="metadata"
            playsInline
            hidden={!playing}
            className="size-full object-contain"
            aria-label="Pratinjau video"
            onLoadedMetadata={() => setPlaybackReady(true)}
            onTimeUpdate={event => {
              const element = event.currentTarget;
              if (typeof element.requestVideoFrameCallback !== "function") setPlayTime(element.currentTime);
            }}
            onEnded={() => seek(last)}
            onError={() => {
              setPlaybackReady(false);
              if (playing) {
                setPlaying(false);
                setError("Pemutaran video tidak tersedia. Gunakan garis waktu untuk memilih bingkai.");
              }
            }}
          />
          <canvas
            ref={canvas}
            width={previewWidth}
            height={previewHeight}
            hidden={playing}
            role="img"
            aria-label="Pratinjau bingkai"
            className="size-full object-contain"
          />
        </div>
      </div>
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
      <div className="grid shrink-0 grid-cols-[1fr_auto] items-center gap-x-2 border-t bg-background px-2 py-1.5 sm:grid-cols-[1fr_auto_1fr] sm:px-4">
        <div className="flex min-w-0 flex-col text-xs tabular-nums">
          <span><span>{timeLabel(position)}</span> <span className="hidden text-muted-foreground sm:inline">/ {timeLabel(duration)}</span></span>
          <span className="text-muted-foreground">Bingkai {activeIndex + 1} / {timestamps.length}</span>
        </div>
        <div className="col-span-2 row-start-2 flex justify-center gap-1 sm:col-span-1 sm:row-start-auto">
          <Button variant="ghost" size="icon" aria-label="Bingkai sebelumnya" title="Bingkai sebelumnya" disabled={activeIndex === 0} onClick={() => seek(activeIndex - 1)}><SkipBack /></Button>
          <Button variant="secondary" size="icon" disabled={!playbackReady} aria-label={playing ? "Jeda video" : "Putar video"} title={playing ? "Jeda video" : "Putar video"} onClick={togglePlayback}>{playing ? <Pause /> : <Play />}</Button>
          <Button variant="ghost" size="icon" aria-label="Bingkai berikutnya" title="Bingkai berikutnya" disabled={activeIndex === last} onClick={() => seek(activeIndex + 1)}><SkipForward /></Button>
        </div>
        <Button className="justify-self-end" disabled={!frameReady || playing || scrubTime !== null || saving} onClick={() => void save()}><Download data-icon="inline-start" /> Simpan PNG</Button>
      </div>
      <StillTimeline
        video={video}
        index={activeIndex}
        position={position}
        interacting={playing || scrubTime !== null || saving || (rendered !== index && !error)}
        onSelect={seek}
        onScrub={scrub}
      />
    </section>
  );
}
