import { availableSparkCategories } from "@evetry/core/product-presentation";
import { ProductLibrary } from "@evetry/spark/product-library";
import { EvetryLogo } from "@evetry/ui/components/EvetryLogo";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@evetry/ui/components/ui/alert-dialog";
import { WorkspaceDock } from "@evetry/ui/components/workspace-dock";
import {
  useWorkspaceNavigation,
  WorkspaceNavigationProvider,
} from "@evetry/ui/components/workspace-navigation";
import { WorkspaceOverlay } from "@evetry/ui/components/workspace-overlay";
import { PanelHeading } from "@evetry/ui/components/workspace-panel";
import { useMediaQuery } from "@evetry/ui/hooks/use-media-query";
import { SparkSheet } from "@evetry/ui/mobile";
import "@evetry/ui/mobile.css";
import {
  Link,
  useBlocker,
  useLocation,
  useNavigate,
  useParams,
  useSearch,
} from "@tanstack/react-router";
import {
  ArrowLeft,
  ChevronDown,
  FolderOpen,
  LayoutGrid,
  Package,
  X,
} from "lucide-react";
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { DocumentControls } from "../../components/document-controls";
import { SparkToolList } from "../../components/spark-tool-list";
import { WorkspaceProjects } from "../../components/workspace-projects";
import {
  shouldBlockProductNavigation,
  sparkWorkspacePath,
} from "./library-navigation";
import { sparkToolForPath } from "./tool-catalog";
import { SPARK_BACKGROUND_PHOTOS } from "./background-photos";

import { useEditor } from "@evetry/core/editor";
import { readWorkspace, type Workspace } from "@evetry/core/workspaces";
import { MagicScope, ToolScope } from "@evetry/spark/magic-state";
import { Alert, AlertDescription } from "@evetry/ui/components/ui/alert";
import { Button } from "@evetry/ui/components/ui/button";
import { Skeleton } from "@evetry/ui/components/ui/skeleton";
import { ProjectLibrary } from "../../components/project-library";
import { useProject } from "../use-project";
import { useWorkspace } from "../use-workspace";
const EvetryCatalogPanel = lazy(() =>
  import("@evetry/spark/evetry-catalog").then((module) => ({
    default: module.EvetryCatalogPanel,
  })),
);
const MixMatch = lazy(() =>
  import("@evetry/spark/mix-match").then((module) => ({
    default: module.MixMatchView,
  })),
);
const Attribute = lazy(() =>
  import("@evetry/spark/atribut-json").then((module) => ({
    default: module.AttributeJsonView,
  })),
);
const Clean = lazy(() =>
  import("@evetry/spark/foto-produk").then((module) => ({
    default: module.CleanProductView,
  })),
);
const Storyboard = lazy(() =>
  import("@evetry/spark/storyboard").then((module) => ({
    default: module.StoryboardView,
  })),
);
function SparkTools({
  workspace,
  pathname,
}: {
  workspace: Workspace;
  pathname: string;
}) {
  const navigate = useNavigate();
  const tool = sparkToolForPath(pathname)?.id ?? "hub";
  const back = () => {
    void navigate({ to: "/spark", search: { project: workspace.projectId } });
  };
  const categories = availableSparkCategories(workspace.products);
  const props = { products: workspace.products, categories, onBack: back };
  return (
    <ToolScope.Provider key={tool} value={tool}>
      <div className={tool === "hub" ? "spark-tool-hub" : "spark-tool-active"}>
        <Suspense fallback={<Skeleton className="h-80 w-full" />}>
          {tool === "mix-match" ? (
            <MixMatch {...props} />
          ) : tool === "attribute" ? (
            <Attribute {...props} />
          ) : tool === "clean" ? (
            <Clean {...props} />
          ) : tool === "storyboard" ? (
            <Storyboard {...props} backgroundPhotos={SPARK_BACKGROUND_PHOTOS} />
          ) : (
            <section className="spark-launchpad">
              <div className="spark-intro">
                <h1>Alat Spark</h1>
              </div>
              <SparkToolList projectId={workspace.projectId} />
            </section>
          )}
        </Suspense>
      </div>
    </ToolScope.Provider>
  );
}
export function Spark() {
  return (
    <WorkspaceNavigationProvider>
      <SparkWorkspace />
    </WorkspaceNavigationProvider>
  );
}
function SparkWorkspace() {
  const compact = useMediaQuery("(max-width: 1023px)");
  const pathname = useLocation({ select: (location) => location.pathname });
  const [navigationOpen, setNavigationOpen] = useState(
    () =>
      !compact ||
      pathname.startsWith("/spark/pustaka") ||
      pathname === "/spark/proyek",
  );
  const [pendingPanelAction, setPendingPanelAction] = useState<
    (() => void) | null
  >(null);
  const [editorVersion, setEditorVersion] = useState(0);
  const navigation = useWorkspaceNavigation();
  const activeTool = sparkToolForPath(pathname);
  const navigate = useNavigate();
  const search = useSearch({ strict: false }) as {
    project?: string;
    returnTo?: string;
  };
  const params = useParams({ strict: false }) as { productId?: string };
  const isLibrary =
    pathname === "/spark/pustaka" || pathname.startsWith("/spark/pustaka/");
  const isProjects = pathname === "/spark/proyek";
  const isProductEditor = isLibrary && pathname !== "/spark/pustaka";
  const mode = isLibrary ? "library" : isProjects ? "projects" : "tools";
  const lastWorkflowPath = useRef("/spark");
  const workflowPath = sparkWorkspacePath(
    pathname,
    search.returnTo,
    lastWorkflowPath.current,
  );
  useEffect(() => {
    lastWorkflowPath.current = workflowPath;
  }, [workflowPath]);
  const workspaceRoot = useRef<HTMLElement>(null);
  const dirty = useRef(false);
  const closeNavigation = () => {
    const close = () => {
      setNavigationOpen(false);
      setEditorVersion((version) => version + 1);
      if (!compact)
        workspaceRoot.current
          ?.querySelector<HTMLButtonElement>(
            '.workspace-dock [aria-current="page"]',
          )
          ?.focus();
    };
    if (dirty.current) setPendingPanelAction(() => close);
    else close();
  };
  const onDirtyChange = useCallback((value: boolean) => {
    dirty.current = value;
  }, []);
  const blocker = useBlocker({
    shouldBlockFn: ({ current, next }) =>
      shouldBlockProductNavigation(
        dirty.current,
        {
          pathname: current.pathname,
          project: (current.search as { project?: string }).project,
        },
        {
          pathname: next.pathname,
          project: (next.search as { project?: string }).project,
        },
      ),
    enableBeforeUnload: () => dirty.current,
    withResolver: true,
  });
  const { project, error } = useProject("spark");
  const scrollArea = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scrollArea.current?.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [workflowPath, project?.id]);
  const {
    workspace,
    setWorkspace,
    error: workspaceError,
  } = useWorkspace(project?.id);
  const [notice, setNotice] = useState("");
  const [projectOpen, setProjectOpen] = useState(false);
  const [catalogOpen, setCatalogOpen] = useState(false);

  const update = useEditor((state) => state.update);
  if (error || workspaceError)
    return (
      <main className="page">
        <Alert variant="destructive">
          <AlertDescription>{error || workspaceError}</AlertDescription>
        </Alert>
      </main>
    );
  if (!project || project.app !== "spark" || !workspace)
    return (
      <main className="page">
        <p role="status">Memuat Spark…</p>
      </main>
    );
  const returnTo = search.returnTo ?? "/spark";
  const librarySearch = {
    project: project.id,
    returnTo: workflowPath,
  };
  const openLibrary = () => {
    setCatalogOpen(false);
    setProjectOpen(false);
    setNavigationOpen(true);
    void navigate({ to: "/spark/pustaka", search: librarySearch });
  };
  const backAction =
    navigationOpen && (isLibrary || isProjects) ? undefined : navigation;
  const panelTitles = {
    tools: "Alat Spark",
    library: "Produk",
    projects: "Proyek Spark",
  };
  const sidebar =
    mode === "tools" ? (
      <SparkToolList
        compact
        projectId={project.id}
        activePath={workflowPath}
        onOpen={(path) => {
          void navigate({ to: path, search: { project: project.id } });
          setNavigationOpen(false);
        }}
      />
    ) : mode === "projects" ? (
      <WorkspaceProjects
        app="spark"
        currentId={project.id}
        onOpen={(id) => {
          void navigate({ to: workflowPath, search: { project: id } });
          setNavigationOpen(false);
        }}
        onCreate={() => {
          void navigate({ to: "/spark", search: {} });
          setNavigationOpen(false);
        }}
      />
    ) : (
      <div className="flex min-h-0 flex-col gap-6">
        {catalogOpen && !isProductEditor ? (
          <Suspense fallback={<Skeleton className="h-80 w-full" />}>
            <EvetryCatalogPanel
              key={project.id}
              projectId={project.id}
              density="compact"
              onClose={() => setCatalogOpen(false)}
              onImport={async () =>
                setWorkspace(await readWorkspace(project.id))
              }
            />
          </Suspense>
        ) : (
          <ProductLibrary
            key={project.id + ":" + editorVersion}
            compact
            showHeading={false}
            workspace={workspace}
            onChange={setWorkspace}
            onImport={() => setCatalogOpen(true)}
            productId={params.productId}
            createNew={pathname === "/spark/pustaka/baru"}
            onDirtyChange={onDirtyChange}
            onOpenProduct={(productId) => {
              void navigate({
                to: "/spark/pustaka/$productId",
                params: { productId },
                search: librarySearch,
              });
            }}
            onCreate={() => {
              void navigate({
                to: "/spark/pustaka/baru",
                search: librarySearch,
              });
            }}
            onBack={() => {
              void navigate({ to: "/spark/pustaka", search: librarySearch });
            }}
          />
        )}
        {!isProductEditor && !catalogOpen && (
          <ProjectLibrary
            collectionsOnly
            workspace={workspace}
            onChange={setWorkspace}
          />
        )}
      </div>
    );
  return (
    <main className="page magic-page spark-workspace" ref={workspaceRoot}>
      <header className="editor-commandbar spark-commandbar">
        <Button
          variant="ghost"
          size="icon"
          nativeButton={Boolean(backAction)}
          onClick={backAction?.onBack}
          render={
            backAction ? undefined : (
              <Link
                to={
                  isLibrary
                    ? isProductEditor
                      ? "/spark/pustaka"
                      : returnTo
                    : activeTool || isProjects
                      ? "/spark"
                      : "/"
                }
                search={
                  isLibrary
                    ? librarySearch
                    : activeTool || isProjects
                      ? { project: project.id }
                      : {}
                }
              />
            )
          }
          aria-label={
            backAction?.label ??
            (isLibrary
              ? isProductEditor
                ? "Kembali ke produk"
                : "Kembali ke workflow"
              : activeTool || isProjects
                ? "Semua alat Spark"
                : "Kembali ke Lab")
          }
        >
          <ArrowLeft />
        </Button>
        <Button
          variant="ghost"
          className="editor-document"
          type="button"
          onClick={() => setProjectOpen(true)}
          aria-label="Dokumen Spark"
        >
          <span className="editor-identity">
            <EvetryLogo className="size-auto h-4 w-16 shrink-0 fill-current" />
            <span>Spark</span>
          </span>
          <span className="editor-document-name">
            {project.name}
            <ChevronDown className="size-3" />
          </span>
        </Button>
      </header>
      <div className="spark-workspace-body">
        <WorkspaceDock
          className="spark-dock"
          label="Navigasi workspace Spark"
          value={mode}
          onValueChange={(value) => {
            if (value === mode) {
              if (navigationOpen) closeNavigation();
              else setNavigationOpen(true);
              return;
            }
            setNavigationOpen(true);
            if (value === "library") openLibrary();
            else
              void navigate({
                to: value === "projects" ? "/spark/proyek" : workflowPath,
                search: { project: project.id },
              });
          }}
          items={[
            { id: "tools", label: "Alat", icon: LayoutGrid },
            { id: "library", label: "Produk", icon: Package },
            { id: "projects", label: "Proyek", icon: FolderOpen },
          ]}
        />
        {!compact && (
          <aside
            className="spark-workspace-sidebar"
            data-open={navigationOpen}
            aria-label={panelTitles[mode]}
            onKeyDown={(event) => {
              if (event.key === "Escape") closeNavigation();
            }}
          >
            <header className="flex shrink-0 items-center justify-between gap-2 border-b border-border p-4">
              <PanelHeading>{panelTitles[mode]}</PanelHeading>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Tutup panel navigasi"
                onClick={closeNavigation}
              >
                <X />
              </Button>
            </header>
            <div className="spark-navigation-content min-h-0 flex-1 overflow-y-auto p-4">
              {sidebar}
            </div>
          </aside>
        )}
        <div className="spark-workspace-main" ref={scrollArea}>
          <AlertDialog
            open={blocker.status === "blocked" || Boolean(pendingPanelAction)}
            onOpenChange={(open) => {
              if (!open) {
                setPendingPanelAction(null);
                if (blocker.status === "blocked") blocker.reset();
              }
            }}
          >
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Perubahan belum disimpan</AlertDialogTitle>
                <AlertDialogDescription>
                  Buang perubahan produk yang belum disimpan?
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel
                  onClick={() => {
                    setPendingPanelAction(null);
                    blocker.reset?.();
                  }}
                >
                  Lanjutkan edit
                </AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => {
                    dirty.current = false;
                    if (pendingPanelAction) {
                      pendingPanelAction();
                      setPendingPanelAction(null);
                    } else blocker.proceed?.();
                  }}
                >
                  Buang perubahan
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          <SparkSheet
            open={projectOpen}
            onOpenChange={setProjectOpen}
            title="Dokumen Spark"
          >
            <DocumentControls
              name={project.name}
              onRename={(name) => update({ ...project, name })}
              onImported={() => setProjectOpen(false)}
            />
          </SparkSheet>{" "}
          <MagicScope
            key={project.id}
            workspace={workspace}
            report={setNotice}
            openProducts={(productId) => {
              setNavigationOpen(true);
              setCatalogOpen(false);
              if (productId)
                void navigate({
                  to: "/spark/pustaka/$productId",
                  params: { productId },
                  search: librarySearch,
                });
              else
                void navigate({ to: "/spark/pustaka", search: librarySearch });
            }}
          >
            <SparkTools
              key={project.id}
              workspace={workspace}
              pathname={workflowPath}
            />
          </MagicScope>
        </div>
      </div>
      {compact && (
        <WorkspaceOverlay
          mode="drawer"
          open={navigationOpen}
          onOpenChange={(open) => {
            if (open) setNavigationOpen(true);
            else closeNavigation();
          }}
          title={panelTitles[mode]}
        >
          {sidebar}
        </WorkspaceOverlay>
      )}
      {notice && (
        <Alert className="mt-4">
          <AlertDescription>{notice}</AlertDescription>
        </Alert>
      )}
    </main>
  );
}
