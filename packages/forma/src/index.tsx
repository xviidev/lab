import { useState, type ReactNode } from "react";
import { useMediaQuery } from "@evetry/ui/hooks/use-media-query";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Download,
  Undo2,
  Redo2,
  Pencil,
  Minus,
  Plus,
  ListOrdered,
} from "lucide-react";
import { Button } from "@evetry/ui/components/ui/button";
import { WorkspaceOverlay } from "@evetry/ui/components/workspace-overlay";
import { WorkspaceDocument } from "@evetry/ui/components/workspace-document";
import { extractImageFilesFromClipboardEvent } from "@evetry/ui/lib/clipboard";
import type { StudioProps, StudioSidebarMode } from "./studio-types";
import { StudioProvider, useStudio } from "./studio-context";
import { StudioSidebarNav } from "./panels/StudioSidebarNav";
import { StudioSidebarPanel } from "./panels/StudioSidebarPanel";
import { StudioCanvasArea } from "./canvas/StudioCanvasArea";
import { DocumentComposer } from "./panels/DocumentComposer";

type EditorChrome = {
  projectName?: string;
  projectControls?: (getSnapshot: ReturnType<typeof useStudio>["getDocumentSnapshot"]) => ReactNode;
  projectsPanel?: ReactNode;
};
const toolNames: Record<StudioSidebarMode, string> = {
  templates: "Desain halaman",
  content: "Produk",
  design: "Konten halaman",
  text: "Edit teks",
  shapes: "Bentuk & warna",
  assets: "Aset gambar",
  layers: "Lapisan",
  export: "Ekspor karya",
  projects: "Proyek Forma",
};
function StudioLayout({
  projectName,
  projectControls,
  projectsPanel,
}: EditorChrome) {
  const studio = useStudio();
  const [projectOpen, setProjectOpen] = useState(false);
  const mobile = useMediaQuery("(max-width: 1023px)");
  return (
    <div
      className="forma-studio flex h-full min-h-0 flex-col overflow-hidden bg-background"
      onPaste={async (event) => {
        const target = event.target as HTMLElement | null;
        if (
          target &&
          (target.tagName === "INPUT" ||
            target.tagName === "TEXTAREA" ||
            target.isContentEditable)
        ) {
          return;
        }
        const files = await extractImageFilesFromClipboardEvent(
          event.nativeEvent,
        );
        if (files[0]) {
          event.preventDefault();
          void studio.handleFileUpload(files[0]);
        }
      }}
    >
      <input
        ref={studio.uploadRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        hidden
        aria-label="Unggah gambar halaman"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void studio.handleFileUpload(file);
          event.target.value = "";
        }}
      />
      <header className="editor-commandbar">
        <Button
          variant="ghost"
          size="icon"
          nativeButton={false}
          render={<Link to="/" />}
          aria-label="Kembali ke Lab"
        >
          <ArrowLeft />
        </Button>
        <WorkspaceDocument app="Forma" name={projectName || "Dokumen tanpa judul"} onClick={() => setProjectOpen(true)} />
        <div className="flex shrink-0 items-center">
          {studio.data && (
            <Button
              variant="ghost"
              size="icon"
              aria-label="Susun dokumen"
              onClick={studio.openComposer}
            >
              <ListOrdered />
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            aria-label="Urungkan"
            disabled={!studio.historyState.undo}
            onClick={studio.undo}
          >
            <Undo2 />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Ulangi"
            disabled={!studio.historyState.redo}
            onClick={studio.redo}
          >
            <Redo2 />
          </Button>
          <Button
            size="sm"
            aria-label="Ekspor karya"
            onClick={() => studio.setSidebarMode("export")}
          >
            <Download data-icon="inline-start" />
            <span className="editor-export-label">Ekspor</span>
          </Button>
        </div>
      </header>
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <StudioSidebarNav />
        {!mobile && <StudioSidebarPanel projectsPanel={projectsPanel} />}
        <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
          <div className="editor-canvas-toolbar">
            <span role="status">
              {studio.saveState === "idle"
                ? "Belum disimpan"
                : studio.saveState === "saving"
                  ? "Menyimpan…"
                  : studio.saveState === "error"
                    ? "Gagal menyimpan"
                    : "Tersimpan di perangkat"}
            </span>
            <div className="flex items-center">
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Perkecil kanvas"
                onClick={() =>
                  studio.setZoomFactor((v) => Math.max(0.3, v - 0.1))
                }
              >
                <Minus />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                aria-label="Pas kanvas ke layar"
                onClick={() => studio.setZoomFactor(1)}
              >
                {studio.zoomPercent}%
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Perbesar kanvas"
                onClick={() =>
                  studio.setZoomFactor((v) => Math.min(3, v + 0.1))
                }
              >
                <Plus />
              </Button>
            </div>
          </div>
          <StudioCanvasArea />
          {mobile && studio.selectedObjectId && (
            <div className="editor-selection-action">
              <Button size="sm" onClick={() => studio.setMobilePanelOpen(true)}>
                <Pencil data-icon="inline-start" />
                {toolNames[studio.sidebarMode]}
              </Button>
            </div>
          )}
        </div>
      </div>
      {mobile && (
        <WorkspaceOverlay
          open={studio.mobilePanelOpen}
          onOpenChange={studio.setMobilePanelOpen}
          title={toolNames[studio.sidebarMode]}
          className="editor-tool-overlay"
          mode="drawer"
          mediaQuery="(max-width: 1023px)"
        >
          <div className="forma-tool-panel">
            <StudioSidebarPanel projectsPanel={projectsPanel} />
          </div>
        </WorkspaceOverlay>
      )}
      <DocumentComposer />
      <WorkspaceOverlay
        open={projectOpen}
        onOpenChange={setProjectOpen}
        title="Dokumen Forma"
        mediaQuery="(max-width: 1023px)"
      >
        <div className="flex flex-col gap-4">{projectControls?.(studio.getDocumentSnapshot)}</div>
      </WorkspaceOverlay>
    </div>
  );
}
export function Studio({
  projectName,
  projectControls,
  projectsPanel,
  ...props
}: StudioProps & EditorChrome) {
  return (
    <StudioProvider {...props}>
      <StudioLayout
        projectName={projectName}
        projectControls={projectControls}
        projectsPanel={projectsPanel}
      />
    </StudioProvider>
  );
}
