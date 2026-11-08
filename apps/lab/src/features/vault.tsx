import { useState } from "react";
import { KeyRound } from "lucide-react";
import { clearLabAiKey, saveLabAiKey } from "@evetry/core/projects";
import { Button } from "@evetry/ui/components/ui/button";

export function Vault() {
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  async function updateKey(action: "save" | "remove") {
    setPending(true);
    setStatus("");
    setError("");
    try {
      if (action === "remove") {
        await clearLabAiKey();
        setStatus("Kunci dihapus dari browser ini.");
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
      setStatus("Akses AI tersimpan. Kembali ke alat yang sedang kamu gunakan.");
    } catch {
      setError("Kunci AI gagal diperbarui. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="page flex flex-col items-start gap-4">
      <h1>Vault</h1>
      <p className="text-sm text-muted-foreground">Simpan akses AI Lab di browser ini.</p>
      <div className="flex flex-wrap gap-2">
        <Button disabled={pending} onClick={() => void updateKey("save")}>
          <KeyRound data-icon="inline-start" />
          Simpan akses AI
        </Button>
        <Button variant="outline" disabled={pending} onClick={() => void updateKey("remove")}>
          Hapus akses lokal
        </Button>
      </div>
      {status && <p role="status" className="text-sm">{status}</p>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </main>
  );
}
