import { useEffect, useId, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Upload } from "lucide-react";
import { importProject } from "@evetry/core/projects";
import { Button } from "@evetry/ui/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@evetry/ui/components/ui/field";
import { Input } from "@evetry/ui/components/ui/input";
import { Alert, AlertDescription } from "@evetry/ui/components/ui/alert";

/** The document menu deliberately contains only naming and portable import. */
export function DocumentControls({
  name,
  onRename,
  onImported,
  beforeImport,
}: {
  name: string;
  onRename: (name: string) => void;
  onImported?: () => void;
  beforeImport?: () => Promise<void>;
}) {
  const id = useId();
  const [title, setTitle] = useState(name);
  const [busy, setBusy] = useState(false);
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
    setBusy(true);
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
      setBusy(false);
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
      <Button
        variant="outline"
        disabled={busy}
        onClick={() => input.current?.click()}
      >
        <Upload data-icon="inline-start" />
        {busy ? "Mengimpor…" : "Impor proyek"}
      </Button>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </FieldGroup>
  );
}
