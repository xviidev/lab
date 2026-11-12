import { DocumentControls } from "../components/document-controls";
import { useBlocker, useNavigate } from "@tanstack/react-router";
import { WorkspaceProjects } from "../components/workspace-projects";
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
  useRef,
} from "react";
import { Button } from "@evetry/ui/components/ui/button";
import { Alert, AlertDescription } from "@evetry/ui/components/ui/alert";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@evetry/ui/components/ui/alert-dialog";
import { Studio } from "@evetry/forma/index";
import type { SavedStudio, LocalBannerAsset } from "@evetry/forma/studio-types";
import {
  getBannerTemplate,
  getBannerTemplateInputDefaults,
} from "@evetry/forma/templates/banner-templates";
import { useProject } from "./use-project";
import { useWorkspace } from "./use-workspace";
import { patchWorkspace, readWorkspace } from "@evetry/core/workspaces";
import { db, defaultBanner, exportProject } from "@evetry/core/projects";
import { useEditor } from "@evetry/core/editor";
import { formaDataFromWorkspace } from "@evetry/core/adapters/forma";
import "@evetry/forma/template-fonts.css";
import "@evetry/ui/mobile.css";

const EvetryCatalogPanel = lazy(() =>
  import("@evetry/spark/evetry-catalog").then((module) => ({
    default: module.EvetryCatalogPanel,
  })),
);
const ProductLibrary = lazy(() => import('@evetry/spark/product-library').then(module => ({ default: module.ProductLibrary })));

export function Forma() {
  const navigate = useNavigate();
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [libraryEditor, setLibraryEditor] = useState<{ productId?: string; createNew?: boolean } | null>(null);
  const [libraryVersion, setLibraryVersion] = useState(0);
  const dirtyProduct = useRef(false);
  const [pendingLibraryAction, setPendingLibraryAction] = useState<(() => void) | null>(null);
  const onProductDirtyChange = useCallback((dirty: boolean) => { dirtyProduct.current = dirty; }, []);
  const beforeLibraryLeave = useCallback((proceed: () => void) => {
    if (dirtyProduct.current) setPendingLibraryAction(() => proceed);
    else proceed();
  }, []);
  const blocker = useBlocker({
    shouldBlockFn: ({ current, next }) => dirtyProduct.current && (current.pathname !== next.pathname || Boolean((current.search as { project?: string }).project && (current.search as { project?: string }).project !== (next.search as { project?: string }).project)),
    enableBeforeUnload: () => dirtyProduct.current,
    withResolver: true,
  });
  const { project, error, persisted, createNew } = useProject("forma");
  const {
    workspace,
    setWorkspace,
    error: workspaceError,
  } = useWorkspace(project?.id);
  const [initialStudio, setInitialStudio] = useState<{
    id: string;
    document?: SavedStudio;
    fresh?: boolean;
  } | null>(null);
  const [notice, setNotice] = useState("");
  const update = useEditor((state) => state.update);
  const formaInput = useMemo(() => {
    try {
      return {
        data: workspace ? formaDataFromWorkspace(workspace) : undefined,
        error: "",
      };
    } catch {
      return {
        data: undefined,
        error:
          "Data produk tidak valid untuk Forma. Periksa produk dan koleksi proyek.",
      };
    }
  }, [workspace]);
  const save = useCallback(
    (studio: SavedStudio, assets: LocalBannerAsset[]) => {
      if (!project) return Promise.resolve();
      return patchWorkspace(project.id, { studio, assets });
    },
    [project?.id],
  );
  useEffect(() => {
    if (!workspace || !project || project.app !== "forma") return;
    let cancelled = false;
    async function load() {
      if (workspace!.studio) {
        if (!cancelled)
          setInitialStudio({ id: project!.id, document: workspace!.studio });
        return;
      }
      // Preserve text, image, and colors from the earlier Lab banner format.
      const legacy = project!.app === "forma" ? project!.data : null;
      const defaults = getBannerTemplateInputDefaults(
        getBannerTemplate("editorial"),
      );
      const asset = await db.assets.get(project!.id);
      const image = asset
        ? await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.onerror = reject;
            reader.readAsDataURL(asset.blob);
          })
        : "";
      const document: SavedStudio = {
        version: 1,
        selection: null,
        sources: [],
        templateId: "editorial",
        activePageId: "page-start",
        pages: [
          {
            ...defaults.page,
            id: "page-start",
            templateId: "editorial",
            type: "content",
            label: "Halaman 1",
            title: legacy?.title ?? "",
            image,
            code: "",
            pageNumber: 1,
            totalPages: 1,
            backgroundColor: legacy?.background ?? "#f3f3f1",
            highlightColor: legacy?.foreground ?? "#292929",
            zoom: 1,
            offsetX: 0,
            offsetY: 0,
            designLayers: [],
            templateValues: {
              ...defaults.templateValues,
              caption: legacy?.subtitle ?? "",
            },
          },
        ],
      };
      if (!cancelled)
        setInitialStudio({
          id: project!.id,
          document,
          fresh:
            !asset && JSON.stringify(legacy) === JSON.stringify(defaultBanner),
        });
    }
    void load().catch(() => {
      if (!cancelled)
        setNotice(
          "Gambar proyek lama gagal dimuat. Ekspor cadangan sebelum melanjutkan.",
        );
    });
    return () => {
      cancelled = true;
    };
  }, [project?.id, workspace?.projectId]);
  if (error || workspaceError || formaInput.error)
    return (
      <main className="page">
        <Alert variant="destructive">
          <AlertDescription>
            {error || workspaceError || formaInput.error}
          </AlertDescription>
        </Alert>
      </main>
    );
  if (
    !project ||
    project.app !== "forma" ||
    !workspace ||
    initialStudio?.id !== project.id
  )
    return (
      <main className="page">
        <p role="status">Memuat dokumen Forma…</p>
      </main>
    );
  return (
    <main className="page studio-page">
      <div className="studio-frame">
        <Studio
          key={project.id}
          projectName={project.name}
          projectsPanel={
            <WorkspaceProjects
              app="forma"
              currentId={project.id}
              onOpen={(id) => {
                void navigate({ to: "/forma", search: { project: id } });
              }}
              onCreate={createNew}
            />
          }
          sourceImport={
            catalogOpen && (
              <Suspense>
                <EvetryCatalogPanel
                  onClose={() => setCatalogOpen(false)}
                  projectId={project.id}
                  density="compact"
                  onImport={async (selection) => {
                    const saved = await readWorkspace(project.id);
                    setWorkspace(saved);
                    setNotice(
                      selection.shortCodesAvailable
                        ? "Data produk ditambahkan."
                        : "Data produk ditambahkan. Shortcode belum tersedia.",
                    );
                  }}
                />
              </Suspense>
            )
          }
          sourceActions={
            <Button variant="outline" onClick={() => setCatalogOpen(true)}>
              Impor Evetry
            </Button>
          }
          onBeforeLibraryLeave={beforeLibraryLeave}
          renderProductLibrary={filters => <Suspense fallback={<p role="status">Memuat produk…</p>}>
            <ProductLibrary key={`${project.id}-${libraryVersion}`} workspace={workspace} compact
              filters={filters} productId={libraryEditor?.productId} createNew={libraryEditor?.createNew}
              onOpenProduct={productId => setLibraryEditor({ productId })}
              onCreate={() => setLibraryEditor({ createNew: true })}
              onBack={() => beforeLibraryLeave(() => setLibraryEditor(null))}
              onDirtyChange={onProductDirtyChange}
              onImport={() => setCatalogOpen(true)}
              onChange={next => { setWorkspace(next); setNotice('Produk disimpan.'); }} />
          </Suspense>}
          projectControls={(getSnapshot) => (
            <DocumentControls
              name={project.name}
              onRename={(name) => update({ ...project, name })}
              onExport={(name) => exportProject({ ...project, name }, getSnapshot())}
            />
          )}

          replaceStarterOnDataImport={initialStudio.fresh}
          data={formaInput.data}
          initialDocument={initialStudio.document}
          initiallyUnsaved={!persisted}
          initialAssets={workspace.assets}
          onSave={save}
          initialTemplateId="editorial"
        />
      </div>
      <AlertDialog open={Boolean(pendingLibraryAction) || blocker.status === 'blocked'} onOpenChange={open => {
        if (!open) { setPendingLibraryAction(null); blocker.reset?.(); }
      }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Perubahan belum disimpan</AlertDialogTitle>
            <AlertDialogDescription>Buang perubahan produk yang belum disimpan?</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => { setPendingLibraryAction(null); blocker.reset?.(); }}>Lanjutkan edit</AlertDialogCancel>
            <AlertDialogAction onClick={() => {
              dirtyProduct.current = false;
              setLibraryEditor(null);
              setLibraryVersion(version => version + 1);
              if (pendingLibraryAction) { pendingLibraryAction(); setPendingLibraryAction(null); }
              else blocker.proceed?.();
            }}>Buang perubahan</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {notice && (
        <Alert className="mt-4">
          <AlertDescription>{notice}</AlertDescription>
        </Alert>
      )}
    </main>
  );
}
