import { useId, useState } from "react";
import { Check, Copy, Pencil } from "lucide-react";
import { Button } from "@evetry/ui/components/ui/button";
import { Field, FieldLabel } from "@evetry/ui/components/ui/field";
import { Textarea } from "@evetry/ui/components/ui/textarea";
import { WorkspaceOverlay } from "@evetry/ui/components/workspace-overlay";

/** Keep generated text out of the workflow until the user opens its editor. */
export function PromptActions({
  title,
  prompt,
  onChange,
  onCopy,
  copied,
  children,
}: {
  title: string;
  prompt: string;
  onChange: (text: string) => void;
  onCopy: () => void;
  copied: boolean;
  children?: React.ReactNode;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(prompt);
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={onCopy} aria-label={`Salin ${title.toLowerCase()}`}>
          {copied ? (
            <Check data-icon="inline-start" />
          ) : (
            <Copy data-icon="inline-start" />
          )}
          <span role="status">{copied ? "Tersalin" : "Salin prompt"}</span>
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            setText(prompt);
            setOpen(true);
          }}
          aria-label={`Edit ${title.toLowerCase()}`}
        >
          <Pencil data-icon="inline-start" />
          Edit
        </Button>
        {children}
      </div>
      <WorkspaceOverlay
        open={open}
        onOpenChange={setOpen}
        title={`Edit ${title.toLowerCase()}`}
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Batal
            </Button>
            <Button
              disabled={!text.trim()}
              onClick={() => {
                onChange(text);
                setOpen(false);
              }}
            >
              Simpan
            </Button>
          </>
        }
      >
        <Field>
          <FieldLabel htmlFor={id}>Teks lengkap</FieldLabel>
          <Textarea
            id={id}
            value={text}
            maxLength={200000}
            onChange={(event) => setText(event.target.value)}
            className="h-64 field-sizing-fixed"
          />
        </Field>
      </WorkspaceOverlay>
    </>
  );
}
