import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { Button } from "./ui/button";
import { WorkspaceOverlay } from "./workspace-overlay";

interface InstallPrompt extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/** Browser installation UI, shared independently of any app's build tooling. */
export function InstallApp({ name }: { name: string }) {
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [manual, setManual] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const display = window.matchMedia("(display-mode: standalone)");
    const updateDisplay = () => setInstalled(display.matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true);
    updateDisplay();
    setManual(/iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
    const offer = (event: Event) => {
      event.preventDefault();
      setPrompt(event as InstallPrompt);
    };
    const complete = () => { setInstalled(true); setPrompt(null); setOpen(false); };
    window.addEventListener("beforeinstallprompt", offer);
    window.addEventListener("appinstalled", complete);
    display.addEventListener("change", updateDisplay);
    return () => {
      window.removeEventListener("beforeinstallprompt", offer);
      window.removeEventListener("appinstalled", complete);
      display.removeEventListener("change", updateDisplay);
    };
  }, []);

  if (installed || (!prompt && !manual && !open)) return null;
  return <>
    <Button variant="outline" aria-label="Instal aplikasi" disabled={busy} onClick={() => {
      if (!prompt) { setOpen(true); return; }
      const request = prompt;
      setBusy(true);
      void request.prompt().then(() => request.userChoice).catch(() => {
        setOpen(true);
      }).finally(() => { setPrompt(null); setBusy(false); });
    }}>
      <Download data-icon="inline-start" />Instal
    </Button>
    <WorkspaceOverlay open={open} onOpenChange={setOpen} title={`Instal ${name}`}>
      <p>{manual
        ? "Di Safari, buka Bagikan → Tambahkan ke Layar Utama → Tambahkan."
        : "Buka menu browser, lalu pilih Instal aplikasi."}</p>
    </WorkspaceOverlay>
  </>;
}
