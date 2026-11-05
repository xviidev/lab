import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Clapperboard, Film, Music, Type, Settings2, Shapes, Blend, Undo2, Redo2, LoaderCircle, Check, AlertCircle, ArrowLeft, ChevronDown, FolderOpen, X } from "lucide-react";
import { Button } from "@evetry/ui/components/ui/button";
import { WorkspaceDock } from "@evetry/ui/components/workspace-dock";
import { PanelHeading } from "@evetry/ui/components/workspace-panel";
import { WorkspaceOverlay } from "@evetry/ui/components/workspace-overlay";
import { useMediaQuery } from "@evetry/ui/hooks/use-media-query";
import { Input } from "@evetry/ui/components/ui/input";
import { Preview } from "./ui/Preview";
import { Timeline } from "./ui/Timeline";
import { Export } from "./ui/Export";
import { Backup } from "./ui/Backup";
import { useReelShortcuts } from "./ui/use-shortcuts";
import { Badge } from "@evetry/ui/components/ui/badge";
import { EvetryLogo } from "@evetry/ui/components/EvetryLogo";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@evetry/ui/components/ui/resizable";
import {
  createReelProject,
  loadReelProject,
  saveReelProject,
} from "@evetry/core/reel-storage";
import type { ReelProject } from "@evetry/core/reel-document";
import { useReel } from "./store/use-reel";
import { usePreviewProxies } from "./ui/use-preview-proxies";
const Tools = lazy(() => import("./ui/Tools").then(module => ({ default: module.Tools })));

export type ReelProps = {
  projectId: string | null;
  onProjectReady?: (projectId: string) => void;
  onProjectChange?: (projectId: string | null) => void;
  projectsPanel?: (actions: { currentId: string; onOpen: (id: string) => void; onCreate: () => void }) => ReactNode;
  documentControls?: (actions: { name: string; onRename: (name: string) => void; beforeImport: () => Promise<void>; onImported: () => void }) => ReactNode;
};

const sections = [
  { id: "media", label: "Media", icon: Film },
  { id: "clip", label: "Klip", icon: Clapperboard },
  { id: "transition", label: "Transisi", icon: Blend },
  { id: "element", label: "Elemen", icon: Shapes },
  { id: "text", label: "Teks", icon: Type },
  { id: "audio", label: "Audio", icon: Music },
  { id: "document", label: "Dokumen", icon: Settings2 },
  { id: "projects", label: "Proyek", icon: FolderOpen },
] as const;

export function seconds(value: number) {
  const total = Math.max(0, Math.floor(value));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${minutes}:${String(rest).padStart(2, "0")}`;
}

export function Reel({ projectId, onProjectReady, onProjectChange, projectsPanel, documentControls }: ReelProps) {
  const project = useReel((state) => state.project);
  const load = useReel((state) => state.load);
  const undo = useReel((state) => state.undo);
  const redo = useReel((state) => state.redo);
  const past = useReel((state) => state.past);
  const future = useReel((state) => state.future);
  const updateTitle = useReel((state) => state.updateTitle);
  const [section, setSection] = useState<string>("media");
  const mobile = useMediaQuery("(max-width: 1023px)");
  const [toolsOpen, setToolsOpen] = useState(!mobile);
  const [documentOpen, setDocumentOpen] = useState(false);
  const changingProject = useRef(false);
  useEffect(() => setToolsOpen(!mobile), [mobile]);
  useEffect(() => {
    if (mobile || !toolsOpen) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented && !document.querySelector('[role="dialog"]')) setToolsOpen(false);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [mobile, toolsOpen]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [opening, setOpening] = useState(true);
  const [persisted, setPersisted] = useState(false);
  const cleanContent = useRef("");
  const savedId = useRef<string | null>(null);
  const proxies = usePreviewProxies(opening ? null : project);
  const workspace = useRef<HTMLElement>(null);
  const openedId = useRef<string | null>(null);
  const ready = useRef(onProjectReady);
  ready.current = onProjectReady;
  const saveOnExit = useRef(saveDocument);
  saveOnExit.current = saveDocument;
  useReelShortcuts(workspace);
  useEffect(() => () => {
    const current = useReel.getState().project;
    if (current?.id === openedId.current) void saveOnExit.current(current, false).catch(() => {});
  }, []);

  function contentKey(document: ReelProject) {
    const { updatedAt: _updatedAt, ...content } = document;
    return JSON.stringify(content);
  }

  function adoptProject(document: ReelProject, stored: boolean) {
    openedId.current = document.id;
    load(document);
    cleanContent.current = contentKey(useReel.getState().project!);
    savedId.current = stored ? document.id : null;
    setPersisted(stored);
    setSaving(false);
    setSaveError("");
    setOpening(false);
  }

  async function saveDocument(document: ReelProject, announce = true) {
    const content = contentKey(document);
    if (document.id !== openedId.current || content === cleanContent.current) return;
    await saveReelProject(document);
    if (document.id !== openedId.current) return;
    const firstSave = savedId.current !== document.id;
    cleanContent.current = content;
    savedId.current = document.id;
    setPersisted(true);
    if (firstSave && announce) ready.current?.(document.id);
  }

  useEffect(() => {
    if (projectId && openedId.current === projectId) return;
    let cancelled = false;
    setOpening(true);
    setError("");
    async function open() {
      try {
        if (projectId) {
          const stored = await loadReelProject(projectId);
          if (cancelled) return;
          if (!stored) {
            setError("Proyek video tidak ditemukan di perangkat ini.");
            return;
          }
          adoptProject(stored, true);
          return;
        }
        if (!cancelled) adoptProject(createReelProject(), false);
      } catch {
        if (!cancelled)
          setError(
            "Penyimpanan lokal tidak tersedia. Proyek tidak dapat dibuka.",
          );
      }
    }
    const start = setTimeout(() => void open(), 0);
    return () => {
      cancelled = true;
      clearTimeout(start);
    };
  }, [projectId, load]);

  // Debounced autosave: the timeline is a document, not a draft to confirm.
  useEffect(() => {
    if (!project || opening || contentKey(project) === cleanContent.current) {
      setSaving(false);
      return;
    }
    let cancelled = false;
    setSaving(true);
    const timer = setTimeout(() => {
      void saveDocument(project)
        .then(() => {
          if (!cancelled) setSaveError("");
        })
        .catch(() => {
          if (!cancelled)
            setSaveError(
              "Gagal menyimpan perubahan di perangkat. Unduh cadangan proyek.",
            );
        })
        .finally(() => {
          if (!cancelled) setSaving(false);
        });
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [project, opening]);

  async function flushCurrent(announce = true) {
    const current = useReel.getState().project;
    useReel.getState().setPlaying(false);
    if (!current) return;
    try {
      await saveDocument(current, announce);
      setSaveError("");
    } catch (failure) {
      setSaveError("Gagal menyimpan perubahan di perangkat. Unduh cadangan proyek.");
      throw failure;
    }
  }

  async function changeProject(id: string | null) {
    if (changingProject.current || !onProjectChange) return;
    changingProject.current = true;
    try {
      await flushCurrent(false);
      setToolsOpen(!mobile);
      setSection("media");
      if (id === null && !projectId) adoptProject(createReelProject(), false);
      if (id !== useReel.getState().project?.id) onProjectChange(id);
    } catch {
      // Keep the current document open so a failed save can be recovered.
    } finally {
      changingProject.current = false;
    }
  }

  if (error)
    return (
      <main className="page">
        <h1>Reel belum bisa dibuka.</h1>
        <p className="intro-copy">{error}</p>
        <Button render={<Link to="/" />} nativeButton={false}>
          Kembali ke Lab
        </Button>
      </main>
    );

  if (!project || opening)
    return (
      <main className="page">
        <p role="status">Membuka Reel…</p>
      </main>
    );

  function importedProject(id: string) {
    const document = useReel.getState().project;
    if (document?.id === id) adoptProject(document, true);
    ready.current?.(id);
  }

  const panelContent = section === "projects" ? projectsPanel?.({ currentId: project.id, onOpen: id => void changeProject(id), onCreate: () => void changeProject(null) }) : <Suspense fallback={<p role="status">Membuka alat…</p>}><Tools key={project.id} section={section} proxies={proxies} documentActions={<div className="sm:hidden"><Backup compact={false} beforeImport={flushCurrent} onImported={id => { importedProject(id); setToolsOpen(false); }} /></div>} /></Suspense>;

  return (
    <main
      ref={workspace}
      className="reel-workspace flex min-w-0 flex-1 flex-col"
      aria-label="Editor Reel"
    >
      <header className="editor-commandbar shrink-0">
        <Button variant="ghost" size="icon" render={<Link to="/" />} nativeButton={false} aria-label="Kembali ke Lab"><ArrowLeft /></Button>
        <Button variant="ghost" className="editor-document" onClick={() => setDocumentOpen(true)} aria-label="Dokumen Reel">
          <span className="editor-identity"><EvetryLogo className="size-auto h-4 w-16 shrink-0 fill-current" /><span>Reel</span></span>
          <span className="editor-document-name"><span className="truncate">{project.title}</span><ChevronDown className="size-3 shrink-0" /></span>
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Urungkan" title="Urungkan (Ctrl/⌘ Z)"
          disabled={!past.length}
          onClick={undo}
        >
          <Undo2 />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Ulangi" title="Ulangi (Ctrl/⌘ Shift Z)"
          disabled={!future.length}
          onClick={redo}
        >
          <Redo2 />
        </Button>
        <div className="hidden sm:contents"><Backup
          beforeImport={flushCurrent}
          onImported={importedProject}
        /></div>
        <Export />
      </header>

      <WorkspaceOverlay open={documentOpen} onOpenChange={setDocumentOpen} title="Dokumen Reel" className="workspace-overlay">
        {documentControls?.({ name: project.title, onRename: updateTitle, beforeImport: flushCurrent, onImported: () => setDocumentOpen(false) }) ?? <Input aria-label="Judul dokumen" value={project.title} onChange={event => updateTitle(event.target.value)} />}
      </WorkspaceOverlay>
      {saveError && (
        <p role="alert" className="px-3 py-2 text-sm text-destructive">
          {saveError}
        </p>
      )}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <WorkspaceDock
          label="Alat Reel"
          items={sections.map((item) => ({ ...item }))}
          value={section}
          onValueChange={(value) => {
            if (value === "element") useReel.getState().setSelectedClip(null);
            setToolsOpen(value === section ? !toolsOpen : true);
            setSection(value);
          }}
        />
        {mobile ? (
          <WorkspaceOverlay open={toolsOpen} onOpenChange={setToolsOpen} title={sections.find(item => item.id === section)?.label ?? "Alat Reel"} className="workspace-overlay" mediaQuery="(max-width: 1023px)">
            {panelContent}
          </WorkspaceOverlay>
        ) : toolsOpen && (
          <aside className="flex min-h-0 w-80 shrink-0 flex-col border-r border-border" aria-label="Panel alat Reel">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <PanelHeading>{sections.find(item => item.id === section)?.label}</PanelHeading>
              <Button variant="ghost" size="icon" aria-label="Tutup panel" onClick={() => setToolsOpen(false)}><X /></Button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              {panelContent}
            </div>
          </aside>
        )}
        <section className="flex min-w-0 min-h-0 flex-1 flex-col">
          <div className="editor-canvas-toolbar shrink-0">
            <span className="flex items-center gap-1" role="status" aria-label={saveError ? "Belum tersimpan" : saving ? "Menyimpan…" : persisted ? "Tersimpan di perangkat" : "Belum disimpan"}>
              {saveError ? <AlertCircle className="size-3" /> : saving ? <LoaderCircle className="size-3 motion-safe:animate-spin" /> : <Check className="size-3" />}
              {saveError ? "Belum tersimpan" : saving ? "Menyimpan…" : persisted ? "Tersimpan" : "Belum disimpan"}
            </span>
            <span className="flex items-center gap-2"><Badge variant="outline">{project.width}×{project.height}</Badge><span>{project.fps} fps</span></span>
          </div>
          <ResizablePanelGroup orientation="vertical" className="min-h-0 flex-1" id="reel-editor-panels">
            <ResizablePanel id="reel-preview" defaultSize="70%" minSize={150}>
              <div className="flex h-full min-h-0 flex-col">
                <Preview proxies={proxies} onSelect={value => { setSection(value); if (!mobile) setToolsOpen(true); }} onAdd={value => { setSection(value); setToolsOpen(true); }} />
              </div>
            </ResizablePanel>
            <ResizableHandle withHandle aria-label="Atur tinggi timeline" />
            <ResizablePanel id="reel-timeline" defaultSize="30%" minSize={100} maxSize="70%">
              <Timeline preparingMedia={proxies.busy} onTransition={() => { setSection("transition"); setToolsOpen(true); }} onInspect={kind => {
                setSection(kind === "element" ? "element" : kind === "text" ? "text" : "clip");
                setToolsOpen(true);
              }} />
            </ResizablePanel>
          </ResizablePanelGroup>
        </section>
      </div>
    </main>
  );
}
