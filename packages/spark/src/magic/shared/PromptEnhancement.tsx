import { useEffect, useId, useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@evetry/ui/components/ui/button";
import { Field, FieldLabel } from "@evetry/ui/components/ui/field";
import { Textarea } from "@evetry/ui/components/ui/textarea";
import { clearLabAiKey, readLabAiKey } from "@evetry/core/projects";

export function PromptEnhancement({
  prompt,
  onApply,
}: {
  prompt: string;
  onApply: (prompt: string) => void;
}) {
  const id = useId();
  const [showVault, setShowVault] = useState(false);
  const request = useRef<AbortController | null>(null);
  const [pending, setPending] = useState(false);
  const [suggestion, setSuggestion] = useState("");
  const [error, setError] = useState("");

  useEffect(() => () => request.current?.abort(), []);

  async function enhance() {
    if (request.current || !prompt.trim()) return;
    const controller = new AbortController();
    request.current = controller;
    setPending(true);
    setSuggestion("");
    setError("");
    try {
      const accessKey = await readLabAiKey();
      if (controller.signal.aborted) return;
      if (!accessKey || !/^[a-f0-9]{64}$/.test(accessKey)) {
        setShowVault(true);
        return;
      }
      setShowVault(false);
      const response = await fetch("/api/enhance-prompt", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Lab-AI-Key": accessKey },
        body: JSON.stringify({ prompt }),
        redirect: "manual",
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(60_000)]),
      });
      if (controller.signal.aborted) return;
      if (response.status === 401) {
        await clearLabAiKey(accessKey).catch(() => {});
        if (controller.signal.aborted) return;
        setShowVault(true);
        setError("Perbarui akses AI di Vault.");
        return;
      }
      if (response.status === 403) {
        setError("Fitur AI tidak tersedia dari alamat Lab ini.");
        return;
      }
      if (response.status === 413) {
        setError("Prompt terlalu panjang untuk AI.");
        return;
      }
      if (response.status === 429) {
        setError("Batas penggunaan AI tercapai. Coba lagi nanti.");
        return;
      }
      if (
        response.status === 404 ||
        response.status === 405 ||
        response.status === 503 ||
        (response.ok && !response.headers.get("content-type")?.includes("application/json"))
      ) {
        setError("Cloudflare AI Gateway belum tersambung.");
        return;
      }
      if (!response.ok) throw new Error();
      const result: unknown = await response.json();
      if (
        !result ||
        typeof result !== "object" ||
        !("prompt" in result) ||
        typeof result.prompt !== "string" ||
        !result.prompt.trim() ||
        result.prompt.length > 200_000
      ) {
        throw new Error();
      }
      if (!controller.signal.aborted) setSuggestion(result.prompt);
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
        variant="outline"
        disabled={pending || !prompt.trim()}
        onClick={() => void enhance()}
      >
        <Sparkles data-icon="inline-start" />
        {pending ? "Menyiapkan usulan…" : "Kembangkan dengan AI"}
      </Button>
      {showVault && (
        <p className="text-sm">
          Nyalakan Fitur AI di <a className="font-medium text-primary underline" href="/vault" target="_blank" rel="noopener noreferrer">Vault</a>, lalu coba lagi di sini.
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        Teks prompt dikirim ke Cloudflare AI Gateway saat tombol ditekan.
      </p>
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
            className="h-40 field-sizing-fixed"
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
