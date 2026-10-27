import { SearchIcon } from "lucide-react";
import { Button } from "@evetry/ui/components/ui/button";
import { BannerCanvas } from "./BannerCanvas";
import { useStudio } from "../studio-context";
import { StudioPageStrip } from "./StudioPageStrip";

export function StudioCanvasArea() {
  const {
    pages,
    activePage,
    selectedObjectId,
    selectCanvasObject,
    zoomFactor,
    setZoomPercent,
    setPageDraft,
    registerExportAction,
    setExporting,
    setSidebarMode,
    workspaceRef,
    isFullscreen,
  } = useStudio();

  return (
    <section
      ref={workspaceRef}
      id="banner-preview"
      aria-label="Area kerja banner"
      className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-muted/40"
      style={
        isFullscreen
          ? { width: "100vw", height: "100vh", maxWidth: "none" }
          : undefined
      }
    >
      {!pages.length ? (
        <div className="grid min-h-112 flex-1 place-items-center p-8 text-center">
          <div className="max-w-sm rounded-2xl border border-border bg-card p-8">
            <span className="mx-auto grid size-12 place-items-center rounded-xl bg-muted text-muted-foreground">
              <SearchIcon className="size-5" />
            </span>
            <h2 className="mt-4 text-lg font-semibold">Mulai desain banner</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Mulai dari template, lalu tambahkan produk atau koleksi dari panel
              Sumber.
            </p>
            <Button
              className="mt-5 rounded-lg"
              onClick={() => setSidebarMode("content")}
            >
              Buka Sumber
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden p-0">
            <BannerCanvas
              page={activePage}
              selectedObjectId={selectedObjectId}
              onSelectObject={selectCanvasObject}
              zoomFactor={zoomFactor}
              onZoomStatusChange={setZoomPercent}
              onPageUpdate={setPageDraft}
              onExportReady={registerExportAction}
              onExportingChange={setExporting}
            />
          </div>
          <StudioPageStrip />
        </>
      )}
    </section>
  );
}
