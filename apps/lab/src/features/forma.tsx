import { DocumentControls } from "../components/document-controls";
import { useNavigate } from "@tanstack/react-router";
import { WorkspaceProjects } from "../components/workspace-projects";
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Button } from "@evetry/ui/components/ui/button";
import { Alert, AlertDescription } from "@evetry/ui/components/ui/alert";
import { Studio } from "@evetry/forma/index";
import type { SavedStudio, LocalBannerAsset } from "@evetry/forma/studio-types";
import {
  getBannerTemplate,
  getBannerTemplateInputDefaults,
} from "@evetry/forma/templates/banner-templates";
import { useProject } from "./use-project";
import { useWorkspace } from "./use-workspace";
import { patchWorkspace, readWorkspace } from "@evetry/core/workspaces";
import { db, defaultBanner } from "@evetry/core/projects";
import { useEditor } from "@evetry/core/editor";
import { formaDataFromWorkspace } from "@evetry/core/adapters/forma";
import "@evetry/forma/template-fonts.css";

const EvetryCatalogPanel = lazy(() =>
  import("@evetry/spark/evetry-catalog").then((module) => ({
    default: module.EvetryCatalogPanel,
  })),
);

export function Forma() {
  const navigate = useNavigate();
  const [catalogOpen, setCatalogOpen] = useState(false);
  const { project, error, persisted } = useProject("forma");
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
              onCreate={() => {
                void navigate({ to: "/forma", search: {} });
              }}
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
          projectControls={
            <DocumentControls
              name={project.name}
              onRename={(name) => update({ ...project, name })}
            />
          }

          replaceStarterOnDataImport={initialStudio.fresh}
          data={formaInput.data}
          initialDocument={initialStudio.document}
          initiallyUnsaved={!persisted}
          initialAssets={workspace.assets}
          onSave={save}
          initialTemplateId="editorial"
        />
      </div>
      {notice && (
        <Alert className="mt-4">
          <AlertDescription>{notice}</AlertDescription>
        </Alert>
      )}
    </main>
  );
}
