import { useEffect, useRef, useState } from "react";
import { Button } from "@evetry/ui/components/ui/button";
import { Progress, ProgressLabel, ProgressValue } from "@evetry/ui/components/ui/progress";
import { WorkspaceOverlay } from "@evetry/ui/components/workspace-overlay";
import { timelineDuration } from "@evetry/core/reel-document";
import { useReel } from "../store/use-reel";
import { Download, Video, Play, LoaderCircle, CheckCircle2 } from "lucide-react";
import type { ExportProgress } from "../export/exporter";

export function Export() {
  const project = useReel((state) => state.project);
  const [open, setOpen] = useState(false);
  const [progress, setProgress] = useState<ExportProgress | null>(null);
  const [result, setResult] = useState<{
    url: string;
    filename: string;
    format: string;
  } | null>(null);
  const [error, setError] = useState("");
  const controller = useRef<AbortController | null>(null);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      controller.current?.abort();
    };
  }, []);
  useEffect(
    () => () => {
      if (result) URL.revokeObjectURL(result.url);
    },
    [result],
  );
  useEffect(() => {
    controller.current?.abort();
    setResult(null);
    setError("");
  }, [project?.id]);
  const busy = progress !== null;
  const percent = progress ? progress.phase === "finalize" ? 100 : Math.min(100, Math.round(progress.frame / Math.max(1, progress.total) * 100)) : 0;
  const phaseLabel = progress?.phase === "prepare" ? "Menyiapkan ekspor…"
    : progress?.phase === "finalize" ? "Menyelesaikan berkas…" : "Merender video…";
  async function start() {
    if (!project || controller.current) return;
    const abort = new AbortController();
    controller.current = abort;
    useReel.getState().setPlaying(false);
    setResult(null);
    setError("");
    setProgress({
      frame: 0,
      total: Math.ceil(timelineDuration(project) * project.fps),
      format: null,
      phase: "prepare",
    });
    try {
      const { exportReel } = await import("../export/exporter");
      const exported = await exportReel(project, abort.signal, (value) => {
        if (mounted.current) setProgress(value);
      });
      if (mounted.current && !abort.signal.aborted)
        setResult({
          url: URL.createObjectURL(exported.blob),
          filename: exported.filename,
          format: exported.format,
        });
    } catch (error) {
      if (mounted.current)
        setError(
          error instanceof DOMException && error.name === "AbortError"
            ? "Ekspor dibatalkan."
            : error instanceof Error
              ? error.message
              : "Ekspor gagal. Periksa ruang memori perangkat.",
        );
    } finally {
      controller.current = null;
      if (mounted.current) setProgress(null);
    }
  }
  return (
    <>
      <Button
        size="sm"
        aria-label="Ekspor video" title="Ekspor video"
        disabled={!project || !timelineDuration(project)}
        onClick={() => setOpen(true)}
      >
        <Video data-icon="inline-start" />
        <span className="editor-export-label">Ekspor</span>
      </Button>
      <WorkspaceOverlay
        open={open}
        onOpenChange={(value) => {
          if (!value) controller.current?.abort();
          setOpen(value);
        }}
        title="Ekspor video"
        footer={
          <>
            {busy ? (
              <Button
                variant="outline"
                onClick={() => controller.current?.abort()}
              >
                Batalkan
              </Button>
            ) : (
              <Button onClick={() => void start()}><Play data-icon="inline-start" />Mulai ekspor</Button>
            )}
            {result && (
              <Button
                onClick={() => {
                  const link = document.createElement("a");
                  link.href = result.url;
                  link.download = result.filename;
                  link.hidden = true;
                  document.body.append(link);
                  link.click();
                  link.remove();
                }}
              >
                Unduh {result.format.toUpperCase()}
                <Download data-icon="inline-end" />
              </Button>
            )}
          </>
        }
      >
        <p className="text-sm text-muted-foreground">
          MP4 H.264/AAC. WebM digunakan jika codec MP4 tidak tersedia. Ekspor
          memakai dokumen saat tombol ditekan.
        </p>
        {progress && (
          <div className="flex flex-col gap-2">
            <Progress value={percent} aria-valuetext={`${phaseLabel} ${percent}%`}>
              <ProgressLabel><span className="flex items-center gap-2" role="status"><LoaderCircle className="size-4 motion-safe:animate-spin" aria-hidden="true" />{phaseLabel}</span></ProgressLabel>
              {progress.phase !== "prepare" && <ProgressValue />}
            </Progress>
            <p className="text-xs text-muted-foreground tabular-nums">
              {progress.phase === "prepare" ? "Memeriksa media dan codec…"
                : `${progress.format?.toUpperCase() ?? "Video"} · ${progress.frame} / ${progress.total} frame`}
            </p>
          </div>
        )}
        {result && (
          <div className="flex flex-col gap-2">
            <Progress value={100} aria-label="Ekspor selesai" />
            <p role="status" className="flex items-center gap-2 text-sm"><CheckCircle2 className="size-4 shrink-0 text-primary" aria-hidden="true" />
            {result.format === "webm"
              ? "Codec MP4 tidak tersedia. WebM siap diunduh."
              : "MP4 siap diunduh."}
            </p>
          </div>
        )}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </WorkspaceOverlay>
    </>
  );
}
