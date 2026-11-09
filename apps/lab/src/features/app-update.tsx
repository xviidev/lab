import { useEffect, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import { WorkspaceOverlay } from "@evetry/ui/components/workspace-overlay";
import { Button } from "@evetry/ui/components/ui/button";
import { Progress, ProgressLabel } from "@evetry/ui/components/ui/progress";
import { useFileOperations } from "@evetry/core/file-operations";

type Phase = "idle" | "downloading" | "ready" | "applying" | "restart" | "failed";

export function AppUpdate() {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return null;
  return <UpdateControl />;
}

function UpdateControl() {
  const fileBusy = useFileOperations((count) => count > 0);
  const [phase, setPhase] = useState<Phase>("idle");
  const [open, setOpen] = useState(false);
  const apply = useRef<() => void>(() => {});

  useEffect(() => {
    const workers = navigator.serviceWorker;
    let registration: ServiceWorkerRegistration | undefined;
    let observed: ServiceWorker | null = null;
    let controller = workers.controller;
    let checking = false;
    let applying = false;
    let restarting = false;
    let reloadAvailable = false;
    let disposed = false;
    let applyTimeout: number | undefined;
    let restartTimeout: number | undefined;

    function restart() {
      if (restarting) return;
      window.clearTimeout(applyTimeout);
      applying = false;
      reloadAvailable = true;
      restarting = true;
      setPhase("applying");
      restartTimeout = window.setTimeout(() => {
        restarting = false;
        setPhase("restart");
      }, 3_000);
      try {
        window.location.reload();
      } catch {
        window.clearTimeout(restartTimeout);
        restarting = false;
        setPhase("restart");
      }
    }

    function onWorkerState() {
      if (applying && observed?.state === "activated") {
        restart();
        return;
      }
      if (observed?.state === "redundant" && !registration?.waiting) {
        if (applying) {
          window.clearTimeout(applyTimeout);
          applying = false;
          setPhase("failed");
        } else if (!reloadAvailable) {
          setPhase("idle");
          setOpen(false);
        }
      }
      sync();
    }

    function observe(worker: ServiceWorker) {
      if (observed === worker) return;
      observed?.removeEventListener("statechange", onWorkerState);
      observed = worker;
      worker.addEventListener("statechange", onWorkerState);
    }

    function sync() {
      if (!registration || !controller || applying || reloadAvailable) return;
      const installing = registration.installing;
      if (installing) observe(installing);
      if (registration.waiting) setPhase("ready");
      else if (installing?.state === "installing") setPhase("downloading");
    }

    function onControllerChange() {
      const next = workers.controller;
      if (next && controller && next !== controller) {
        window.clearTimeout(applyTimeout);
        if (applying) restart();
        else if (!reloadAvailable) {
          reloadAvailable = true;
          setPhase("ready");
        }
      }
      controller = next;
    }

    async function checkInBackground() {
      if (checking || applying || reloadAvailable) return;
      if (document.visibilityState !== "visible" || !navigator.onLine) return;
      checking = true;
      try {
        if (!registration) {
          const result = await workers.register("/sw.js", { updateViaCache: "none" });
          if (disposed) return;
          registration = result;
          result.addEventListener("updatefound", sync);
        } else if (!registration.waiting && !registration.installing) {
          await registration.update();
        }
        if (!disposed) sync();
      } catch {
        // Retry silently when connectivity or visibility changes.
      } finally {
        checking = false;
      }
    }

    apply.current = () => {
      if (applying || restarting || useFileOperations.getState() > 0) return;
      if (reloadAvailable) {
        restart();
        return;
      }
      const waiting = registration?.waiting;
      if (!waiting) {
        setPhase("idle");
        setOpen(false);
        void checkInBackground();
        return;
      }
      applying = true;
      setPhase("applying");
      observe(waiting);
      try {
        waiting.postMessage({ type: "SKIP_WAITING" });
      } catch {
        applying = false;
        setPhase("failed");
        return;
      }
      applyTimeout = window.setTimeout(() => {
        if (waiting.state === "activated" || workers.controller !== controller) {
          restart();
          return;
        }
        applying = false;
        setPhase("failed");
      }, 30_000);
    };

    const interval = window.setInterval(checkInBackground, 15 * 60_000);
    workers.addEventListener("controllerchange", onControllerChange);
    document.addEventListener("visibilitychange", checkInBackground);
    window.addEventListener("online", checkInBackground);
    void checkInBackground();
    return () => {
      disposed = true;
      window.clearInterval(interval);
      window.clearTimeout(applyTimeout);
      window.clearTimeout(restartTimeout);
      workers.removeEventListener("controllerchange", onControllerChange);
      registration?.removeEventListener("updatefound", sync);
      observed?.removeEventListener("statechange", onWorkerState);
      document.removeEventListener("visibilitychange", checkInBackground);
      window.removeEventListener("online", checkInBackground);
    };
  }, []);

  useEffect(() => {
    if (open && phase === "ready" && !fileBusy) apply.current();
  }, [open, phase, fileBusy]);

  if (phase === "idle") return null;
  const busy = phase === "downloading" || phase === "applying" || phase === "ready";
  const waitingForExport = phase === "ready" && fileBusy;
  const canClose = !busy || waitingForExport;

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
      >
        <RefreshCw data-icon="inline-start" aria-hidden="true" />
        Perbarui
      </Button>
      <WorkspaceOverlay
        open={open}
        onOpenChange={(next) => { if (next || canClose) setOpen(next); }}
        title="Pembaruan Lab"
        showCloseButton={false}
        footer={canClose && (
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>
              {waitingForExport ? "Nanti" : "Tutup"}
            </Button>
            {phase === "restart" && <Button disabled={fileBusy} onClick={() => apply.current()}>Muat ulang</Button>}
            {phase === "failed" && <Button disabled={fileBusy} onClick={() => apply.current()}>Coba lagi</Button>}
          </>
        )}
      >
        {busy ? (
          <Progress value={null} className="app-update-progress">
            <ProgressLabel className="font-normal text-muted-foreground" role="status">
              {phase === "downloading" ? "Mengunduh pembaruan…"
                : waitingForExport ? "Menunggu ekspor selesai…" : "Memasang pembaruan…"}
            </ProgressLabel>
          </Progress>
        ) : (
          <p className="text-sm text-muted-foreground" role={phase === "failed" ? "alert" : "status"}>
            {phase === "failed" ? "Pembaruan gagal. Coba lagi."
              : "Pembaruan terpasang. Jika Lab belum dimuat ulang, tutup lalu buka kembali."}
          </p>
        )}
      </WorkspaceOverlay>
    </>
  );
}
