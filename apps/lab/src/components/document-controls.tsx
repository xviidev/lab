import { useEffect, useId, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Download, Upload } from "lucide-react";
import { importProject } from "@evetry/core/projects";
import { Button } from "@evetry/ui/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@evetry/ui/components/ui/field";
import { Input } from "@evetry/ui/components/ui/input";
import { Alert, AlertDescription } from "@evetry/ui/components/ui/alert";

export function DocumentControls({
  name,
  onRename,
  onExport,
  onImported,
  beforeImport,
}: {
  name: string;
  onRename: (name: string) => void;
  onExport: (name: string) => Promise<void>;
  onImported?: () => void;
  beforeImport?: () => Promise<void>;
}) {
  const id = useId();
  const [title, setTitle] = useState(name);
  const [busy, setBusy] = useState<"import" | "export" | null>(null);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  useEffect(() => setTitle(name), [name]);
  const commit = () => {
    const next = title.trim();
    if (next && next !== name) onRename(next);
    else if (!next) setTitle(name);
  };
  const importFile = async (file?: File) => {
    if (!file || busy) return;
    setBusy("import");
    setError("");
    try {
      await beforeImport?.();
      const project = await importProject(file);
      await navigate({
        to: project.app === "forma" ? "/forma" : project.app === "reel" ? "/reel" : "/spark",
        search: { project: project.id },
      });
      onImported?.();
    } catch (failure) {
      setError(
        failure instanceof Error && file.size > 100 * 1024 * 1024
          ? failure.message
          : "Berkas proyek tidak valid. Gunakan cadangan Lab, maksimal 100 MB.",
      );
    } finally {
      setBusy(null);
    }
  };
  const exportFile = async () => {
    if (busy) return;
    setBusy("export");
    setError("");
    try {
      await onExport(title.trim() || name);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Proyek tidak dapat diekspor.");
    } finally {
      setBusy(null);
    }
  };
  return (
    <FieldGroup>
      <Field>
        <FieldLabel htmlFor={id}>Judul dokumen</FieldLabel>
        <Input
          id={id}
          value={title}
          maxLength={200}
          onChange={(event) => setTitle(event.target.value)}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.nativeEvent.isComposing)
              event.currentTarget.blur();
          }}
        />
      </Field>
      <input
        ref={input}
        type="file"
        accept=".json,application/json"
        hidden
        aria-label="Berkas proyek Lab"
        onChange={(event) => {
          void importFile(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
      <div className="grid gap-2 sm:grid-cols-2">
        <Button variant="outline" disabled={Boolean(busy)} onClick={() => input.current?.click()}>
          <Upload data-icon="inline-start" />
          {busy === "import" ? "Mengimpor…" : "Impor proyek"}
        </Button>
        <Button variant="outline" disabled={Boolean(busy)} onClick={() => void exportFile()}>
          <Download data-icon="inline-start" />
          {busy === "export" ? "Mengekspor…" : "Ekspor proyek"}
        </Button>
      </div>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </FieldGroup>
  );
}
