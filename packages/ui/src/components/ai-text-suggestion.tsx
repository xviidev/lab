import { createContext, useContext, useEffect, useId, useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "./ui/button";
import { Field, FieldLabel } from "./ui/field";
import { Textarea } from "./ui/textarea";

export type AiTextKind = "prompt" | "storyboard-video" | "description" | "notes" | "artwork" | "caption";
export type AiTextRequest = (input: { text: string; kind: AiTextKind; maxLength?: number }, signal: AbortSignal) => Promise<
  { suggestion: string } | { error?: string; needsVault?: boolean }
>;
export const AiTextProvider = createContext<AiTextRequest | null>(null);

type Props = { text: string; kind: AiTextKind; maxLength?: number; onApply: (text: string) => void };

export function AiTextSuggestion(props: Props) {
  const requestSuggestion = useContext(AiTextProvider);
  if (!requestSuggestion || !props.text.trim()) return null;
  return <Suggestion key={props.text} {...props} requestSuggestion={requestSuggestion} />;
}

function Suggestion({
  text,
  kind,
  maxLength,
  onApply,
  requestSuggestion,
}: Props & { requestSuggestion: AiTextRequest }) {
  const isPrompt = kind === "prompt" || kind === "storyboard-video";
  const id = useId();
  const [showVault, setShowVault] = useState(false);
  const request = useRef<AbortController | null>(null);
  const [pending, setPending] = useState(false);
  const [suggestion, setSuggestion] = useState("");
  const [error, setError] = useState("");

  useEffect(() => () => request.current?.abort(), []);

  async function enhance() {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setPending(true);
    setSuggestion("");
    setError("");
    try {
      const result = await requestSuggestion({ text, kind, maxLength }, controller.signal);
      if (controller.signal.aborted) return;
      if ("suggestion" in result) {
        setShowVault(false);
        setSuggestion(result.suggestion);
      } else {
        setShowVault(Boolean(result.needsVault));
        setError(result.error ?? "");
      }
    } catch {
      if (!controller.signal.aborted) setError("Gagal mendapatkan usulan AI. Coba lagi.");
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setPending(false);
    }
  }

  return (
    <section className="flex flex-col items-start gap-3">
      <Button
        variant={isPrompt ? "outline" : "ghost"}
        size={isPrompt ? "default" : "sm"}
        disabled={pending}
        onClick={() => void enhance()}
      >
        <Sparkles data-icon="inline-start" />
        {pending ? "Menyiapkan usulan…" : isPrompt ? "Kembangkan dengan AI" : "Rapikan dengan AI"}
      </Button>
      {showVault && (
        <p className="text-sm">
          Nyalakan Fitur AI di <a className="font-medium text-primary underline" href="/vault" target="_blank" rel="noopener noreferrer">Vault</a>, lalu coba lagi di sini.
        </p>
      )}
      <span role="status" className="sr-only">
        {pending ? "Menyiapkan usulan AI" : suggestion ? "Usulan AI siap" : ""}
      </span>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {suggestion && (
        <Field className="w-full">
          <FieldLabel htmlFor={id}>Usulan AI</FieldLabel>
          <Textarea
            id={id}
            value={suggestion}
            readOnly
            rows={isPrompt ? 6 : 3}
          />
          <Button
            variant="secondary"
            className="self-start"
            onClick={() => onApply(suggestion)}
          >
            Gunakan usulan
          </Button>
        </Field>
      )}
    </section>
  );
}
