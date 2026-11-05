import { useRef, useState } from "react";
import { Button } from "@evetry/ui/components/ui/button";
import { WorkspaceOverlay } from "@evetry/ui/components/workspace-overlay";
import { buildReelBackup } from "@evetry/core/reel-backup";
import { download, importProject } from "@evetry/core/projects";
import { loadReelProject } from "@evetry/core/reel-storage";
import { useReel } from "../store/use-reel";
import { Archive } from "lucide-react";

export function Backup({ onImported, beforeImport, compact = true }: { onImported: (id: string) => void; beforeImport: () => Promise<void>; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const input = useRef<HTMLInputElement>(null);
  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      await action();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Cadangan tidak dapat diproses.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Button variant={compact ? "ghost" : "outline"} size={compact ? "icon" : "default"} aria-label="Cadangan proyek" title="Cadangan proyek" onClick={() => setOpen(true)}>
        <Archive />{!compact && "Cadangan proyek"}
      </Button>
      <WorkspaceOverlay
        open={open}
        onOpenChange={(value) => {
          if (!busy) setOpen(value);
        }}
        title="Cadangan proyek"
        footer={
          <>
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => input.current?.click()}
            >
              Impor cadangan
            </Button>
            <Button
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  const project = useReel.getState().project;
                  if (!project) return;
                  download(
                    await buildReelBackup(project),
                    `reel-${project.id.slice(0, 8)}.json`,
                  );
                  setMessage("Cadangan diunduh.");
                })
              }
            >
              Unduh cadangan
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted-foreground">
          Dokumen dan seluruh media disertakan. Maksimal 100 MB per berkas.
          Impor membuat proyek baru.
        </p>
        <p className="text-sm text-muted-foreground">
          Penyimpanan browser dapat terhapus. Simpan cadangan di perangkat Anda.
        </p>
        <input
          ref={input}
          type="file"
          hidden
          accept=".json,application/json"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file)
              void run(async () => {
                await beforeImport();
                const imported = await importProject(file, "reel");
                const document = await loadReelProject(imported.id);
                if (!document)
                  throw new Error("Dokumen impor tidak ditemukan.");
                useReel.getState().load(document);
                onImported(document.id);
                setOpen(false);
              });
          }}
        />
        {busy && (
          <p role="status" className="text-sm">
            Memproses cadangan…
          </p>
        )}
        {message && (
          <p role="status" className="text-sm">
            {message}
          </p>
        )}
      </WorkspaceOverlay>
    </>
  );
}
