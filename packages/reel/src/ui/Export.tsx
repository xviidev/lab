import { useEffect, useRef, useState } from "react";
import { Button } from "@evetry/ui/components/ui/button";
import { Progress, ProgressLabel, ProgressValue } from "@evetry/ui/components/ui/progress";
import { WorkspaceOverlay } from "@evetry/ui/components/workspace-overlay";
import { timelineDuration } from "@evetry/core/reel-document";
import { beginFileOperation } from "@evetry/core/file-operations";
import { download } from "@evetry/core/projects";
import { useReel } from "../store/use-reel";
import { Download, Video, Play, LoaderCircle, CheckCircle2 } from "lucide-react";
import type { ExportProgress, ExportResult } from "../export/exporter";

type SavePicker = (options: {
  suggestedName: string;
  types: { description: string; accept: Record<string, string[]> }[];
}) => Promise<FileSystemFileHandle>;

export function Export() {
  const project = useReel((state) => state.project);
  const [open, setOpen] = useState(false);
  const [progress, setProgress] = useState<ExportProgress | null>(null);
  const [result, setResult] = useState<ExportResult | null>(null);
  const [saving, setSaving] = useState<"picking" | "writing" | null>(null);
  const [savedName, setSavedName] = useState("");
  const [saveFailed, setSaveFailed] = useState(false);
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
  useEffect(() => {
    controller.current?.abort();
    setResult(null);
    setSavedName("");
    setSaveFailed(false);
    setError("");
  }, [project?.id]);
  const picker = (window as Window & { showSaveFilePicker?: SavePicker }).showSaveFilePicker;
  const busy = progress !== null || saving !== null;
  const percent = progress?.phase === "render"
    ? Math.min(100, Math.round(progress.frame / Math.max(1, progress.total) * 100)) : null;
  const phaseLabel = saving === "picking" ? "Memilih lokasi…"
    : saving === "writing" ? "Menyimpan video…"
    : progress?.phase === "prepare" ? "Menyiapkan ekspor…"
    : progress?.phase === "finalize" ? "Menyelesaikan berkas…" : "Merender video…";
  async function start() {
    if (!project || controller.current) return;
    const abort = new AbortController();
    controller.current = abort;
    const finish = beginFileOperation();
    useReel.getState().setPlaying(false);
    setResult(null);
    setSavedName("");
    setSaveFailed(false);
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
        setResult(exported);
    } catch (error) {
      if (mounted.current && useReel.getState().project?.id === project.id)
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
      finish();
    }
  }

  async function save() {
    if (!picker || !result || !project || controller.current) return;
    const abort = new AbortController();
    controller.current = abort;
    const finish = beginFileOperation();
    setError("");
    setSaveFailed(false);
    setSaving("picking");
    try {
      const file = await picker.call(window, {
        suggestedName: result.filename,
        types: [{ description: `Video ${result.format.toUpperCase()}`, accept: { [result.blob.type]: [`.${result.format}`] } }],
      });
      abort.signal.throwIfAborted();
      setSaving("writing");
      const writable = await file.createWritable();
      await result.blob.stream().pipeTo(writable, { signal: abort.signal });
      if (mounted.current && !abort.signal.aborted) setSavedName(file.name);
    } catch (error) {
      if (mounted.current && !abort.signal.aborted &&
          !(error instanceof DOMException && error.name === "AbortError")) {
        setSaveFailed(true);
        setError("Video gagal disimpan. Coba simpan lagi atau unduh hasilnya.");
      }
    } finally {
      controller.current = null;
      if (mounted.current) setSaving(null);
      finish();
    }
  }

  const headerLabel = busy ? (percent === null ? phaseLabel : `Ekspor ${percent}%`)
    : savedName ? "Video tersimpan" : result ? "Video siap disimpan" : error ? "Status ekspor" : "Ekspor video";
  return (
    <>
      <Button
        size="sm"
        aria-label={headerLabel} title={headerLabel}
        disabled={!busy && !result && (!project || !timelineDuration(project))}
        onClick={() => setOpen(true)}
      >
        {busy ? <LoaderCircle data-icon="inline-start" className="motion-safe:animate-spin" />
          : savedName ? <CheckCircle2 data-icon="inline-start" /> : <Video data-icon="inline-start" />}
        {percent !== null ? <span className="tabular-nums">{percent}%</span> : <span className="editor-export-label">{busy ? "Ekspor…" : "Ekspor"}</span>}
      </Button>
      <WorkspaceOverlay
        open={open}
        onOpenChange={setOpen}
        title="Ekspor video"
        showCloseButton={!busy}
        footer={
          <>
            {busy ? (
              <>
                {saving !== "picking" && <Button variant="ghost" onClick={() => controller.current?.abort()}>Batalkan</Button>}
                <Button variant="outline" onClick={() => setOpen(false)}>Kecilkan</Button>
              </>
            ) : result ? (
              <>
                <Button variant="ghost" onClick={() => void start()}>Ekspor lagi</Button>
                {(!picker || saveFailed) && (
                  <Button variant={picker ? "outline" : "default"} onClick={() => download(result.blob, result.filename)}>
                    Unduh {result.format.toUpperCase()}
                    <Download data-icon="inline-end" />
                  </Button>
                )}
                {picker && !savedName && <Button onClick={() => void save()}>Simpan video</Button>}
              </>
            ) : (
              <Button onClick={() => void start()}><Play data-icon="inline-start" />Mulai ekspor</Button>
            )}
          </>
        }
      >
        <p className="text-sm text-muted-foreground">
          MP4 H.264/AAC. WebM digunakan jika codec MP4 tidak tersedia. Ekspor
          memakai dokumen saat tombol ditekan.
        </p>
        {busy && (
          <Progress value={percent} aria-valuetext={percent === null ? phaseLabel : `${phaseLabel} ${percent}%`}>
            <ProgressLabel>
              <span className="flex items-center gap-2" role="status">
                <LoaderCircle className="size-4 motion-safe:animate-spin" aria-hidden="true" />
                {phaseLabel}
              </span>
            </ProgressLabel>
            {percent !== null && <ProgressValue />}
          </Progress>
        )}
        {result && !busy && (
          <p role="status" className="flex items-center gap-2 text-sm">
            <CheckCircle2 className="size-4 shrink-0 text-primary" aria-hidden="true" />
            {savedName ? <span className="break-all">Tersimpan · {savedName}</span>
              : `${result.format.toUpperCase()} siap ${picker ? "disimpan" : "diunduh"}.`}
          </p>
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
