import { useEffect, useId, useState } from "react";
import { Sparkles } from "lucide-react";
import { clearLabAiKey, readLabAiKey, saveLabAiKey } from "@evetry/core/projects";
import { Alert, AlertDescription } from "@evetry/ui/components/ui/alert";
import { Field, FieldContent, FieldDescription, FieldLabel } from "@evetry/ui/components/ui/field";
import { Switch } from "@evetry/ui/components/ui/switch";

export function Vault() {
  const [pending, setPending] = useState(false);
  const [active, setActive] = useState<boolean | null>(null);
  const [error, setError] = useState("");
  const switchId = useId();
  const labelId = useId();
  const descriptionId = useId();

  useEffect(() => {
    let mounted = true;
    void readLabAiKey().then((key) => {
      if (mounted) setActive(Boolean(key));
    }).catch(() => {
      if (mounted) setActive(false);
    });
    return () => { mounted = false; };
  }, []);

  async function updateKey(enabled: boolean) {
    setPending(true);
    setError("");
    try {
      if (!enabled) {
        await clearLabAiKey();
        setActive(false);
        return;
      }
      const response = await fetch("/vault", {
        method: "POST",
        cache: "no-store",
        redirect: "manual",
        signal: AbortSignal.timeout(15_000),
      });
      if (response.status === 403 || response.type === "opaqueredirect") {
        setError("Akses ditolak. Muat ulang Vault dan masuk sebagai pemilik.");
        return;
      }
      if (response.status === 503) {
        setError("Vault belum dikonfigurasi.");
        return;
      }
      if (!response.ok) throw new Error();
      const result: unknown = await response.json();
      if (!result || typeof result !== "object" || !("accessKey" in result) ||
          typeof result.accessKey !== "string" || !/^[a-f0-9]{64}$/.test(result.accessKey)) {
        throw new Error();
      }
      await saveLabAiKey(result.accessKey);
      setActive(true);
    } catch {
      setError("Akses AI gagal diperbarui. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="page">
      <div className="flex max-w-2xl flex-col gap-5">
        <h1>Vault</h1>
        <ul aria-label="Fitur Lab" className="divide-y divide-border rounded-lg border bg-card">
          <li className="px-4 py-3">
            <Field orientation="horizontal" className="min-h-11 items-center gap-3" data-disabled={pending || active === null}>
              <span className="grid size-9 shrink-0 place-items-center self-center rounded-md bg-muted text-muted-foreground">
                <Sparkles className="size-4" aria-hidden="true" />
              </span>
              <FieldContent className="min-w-0">
                <FieldLabel id={labelId} htmlFor={switchId}>Fitur AI</FieldLabel>
                <FieldDescription id={descriptionId} role="status">
                  {pending || active === null ? "Memproses…" : active ? "Aktif di browser ini" : "Akses AI untuk alat Lab"}
                </FieldDescription>
              </FieldContent>
              <Switch
                id={switchId}
                className="self-center"
                nativeButton
                render={<button type="button" />}
                checked={active === true}
                disabled={pending || active === null}
                aria-labelledby={labelId}
                aria-describedby={descriptionId}
                onCheckedChange={(checked) => void updateKey(checked)}
              />
            </Field>
          </li>
        </ul>
        {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
      </div>
    </main>
  );
}
