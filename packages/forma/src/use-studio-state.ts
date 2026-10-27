import * as React from "react";
import type Konva from "konva";
import type {
  AddPageOptions,
  AddPageType,
  BannerDesignLayer,
  BannerDesignObject,
  BannerPage,
  BannerTemplateId,
  HistorySnapshot,
  LocalBannerAsset,
  PageDraft,
  SavedStudio,
  StudioProps,
  StudioSelection,
  StudioSource,
  StudioLoadedSource,
  StudioShortCode,
  StudioSidebarMode,
} from "./studio-types";
import {
  BANNER_TEMPLATES,
  getDefaultBannerTemplateIdForLayout,
  getBannerTemplate,
  getBannerTemplateInputDefaults,
} from "./templates/banner-templates";
import { downloadAllPagesAsPng } from "./engine/export-service";
import { applyStudioPageDraft, numberStudioPages } from "./studio-document";
import { createPagesFromSources, sourceShortCode } from "./source-pages";
import { resolveFormaData } from "./data";
import {
  createPlannedPages,
  emptyDocumentPlan,
  librarySources,
  syncPlanWithLibrary,
  type DocumentPlan,
} from "./document-plan";

export async function compressBannerImage(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / bitmap.width, 1600 / bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Gambar tidak dapat diproses.");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/webp", 0.84);
}

export function useStudioState(props: StudioProps) {
  const storageKey = props.storageKey ?? "evetry-banner-studio-v1";
  const assetsStorageKey = props.assetsStorageKey ?? "evetry-banner-assets-v1";

  const resolvedData = React.useMemo(
    () => (props.data ? resolveFormaData(props.data) : undefined),
    [props.data],
  );
  const products = resolvedData?.products ?? props.products ?? [];
  const collections = resolvedData?.collections ?? props.collections ?? [];
  const shortCodes = resolvedData?.shortCodes ?? props.shortCodes ?? [];
  const categories = props.categories ?? [];

  const [selection, setSelection] = React.useState<StudioSelection>(
    props.initialSelection ?? null,
  );
  const [targetType, setTargetType] = React.useState<"product" | "collection">(
    "product",
  );
  const [sidebarMode, setSidebarModeState] =
    React.useState<StudioSidebarMode>("templates");
  const [mobilePanelOpen, setMobilePanelOpen] = React.useState(false);
  const [composerOpen, setComposerOpen] = React.useState(false);
  const [composition, setComposition] = React.useState<DocumentPlan>(
    () => props.initialDocument?.composition ?? emptyDocumentPlan(),
  );
  const setSidebarMode = (mode: StudioSidebarMode) => {
    setSidebarModeState(mode);
    if (window.matchMedia("(max-width: 1023px)").matches)
      setMobilePanelOpen(true);
  };
  const [selectedSources, setSources] = React.useState<StudioSource[]>(
    props.initialSelection ? [props.initialSelection] : [],
  );
  const sourceKey = props.data
    ? JSON.stringify(librarySources(props.data))
    : "";
  const automaticSources = React.useMemo<StudioSource[]>(
    () => (sourceKey ? JSON.parse(sourceKey) : []),
    [sourceKey],
  );
  const sources = props.data ? automaticSources : selectedSources;
  const [loadedSources, setLoadedSources] = React.useState<
    Partial<Record<string, StudioLoadedSource>>
  >({});
  const [sourceLoadState, setSourceLoadState] = React.useState<
    Partial<Record<string, "loading" | "error">>
  >({});
  const sourceRequests = React.useRef(new Map<string, Promise<void>>());

  const loadSource = React.useCallback(
    (source: StudioSource) => {
      const loader = props.onLoadSource;
      const key = `${source.type}:${source.id}`;
      if (!loader || loadedSources[key] || sourceRequests.current.has(key))
        return;
      setSourceLoadState((current) => ({ ...current, [key]: "loading" }));
      const request = Promise.resolve()
        .then(() => loader(source))
        .then((result) => {
          setLoadedSources((current) => ({ ...current, [key]: result }));
          setSourceLoadState((current) => {
            const next = { ...current };
            delete next[key];
            return next;
          });
        })
        .catch(() => {
          setSourceLoadState((current) => ({ ...current, [key]: "error" }));
        })
        .finally(() => {
          sourceRequests.current.delete(key);
        });
      sourceRequests.current.set(key, request);
    },
    [props.onLoadSource, loadedSources],
  );

  React.useEffect(() => {
    for (const source of sources) {
      if (sourceLoadState[`${source.type}:${source.id}`] !== "error")
        loadSource(source);
    }
  }, [sources, loadSource, sourceLoadState]);
  const [query, setQuery] = React.useState("");
  const [activePageId, setActivePageId] = React.useState("");
  const [selectedObjectId, setSelectedObjectId] = React.useState<string | null>(
    null,
  );
  const [draggedLayerId, setDraggedLayerId] = React.useState<string | null>(
    null,
  );
  const [zoomFactor, setZoomFactor] = React.useState(1);
  const [zoomPercent, setZoomPercent] = React.useState(0);
  const [isFullscreen, setIsFullscreen] = React.useState(false);
  const [canScrollPagesLeft, setCanScrollPagesLeft] = React.useState(false);
  const [canScrollPagesRight, setCanScrollPagesRight] = React.useState(false);

  const workspaceRef = React.useRef<HTMLElement>(null);
  const pageStripRef = React.useRef<HTMLElement>(null);
  const thumbnailStagesRef = React.useRef(new Map<string, Konva.Stage>());
  const uploadRef = React.useRef<HTMLInputElement>(null);
  const titleRef = React.useRef<HTMLTextAreaElement>(null);

  const [documentPages, setDocumentPages] = React.useState<BannerPage[] | null>(
    null,
  );
  const [drafts, setDrafts] = React.useState<Record<string, PageDraft>>({});
  const [localImages, setLocalImages] = React.useState<Record<string, string>>(
    {},
  );
  const [localAssets, setLocalAssets] = React.useState<LocalBannerAsset[]>([]);
  const [assetsRestored, setAssetsRestored] = React.useState(false);
  const [exporting, setExporting] = React.useState(false);
  const [saveState, setSaveState] = React.useState<
    "idle" | "saving" | "saved" | "error"
  >(props.initiallyUnsaved ? "idle" : "saved");
  const [historyState, setHistoryState] = React.useState({ undo: 0, redo: 0 });

  const historyActionsRef = React.useRef({ undo: () => {}, redo: () => {} });
  const historyRef = React.useRef<{
    past: HistorySnapshot[];
    future: HistorySnapshot[];
    baseline: string | null;
    pending: HistorySnapshot | null;
    timer: number | null;
    latest: HistorySnapshot | null;
    skipNext: boolean;
  }>({
    past: [],
    future: [],
    baseline: null,
    pending: null,
    timer: null,
    latest: null,
    skipNext: false,
  });

  // Export action callback for single page
  const [exportAction, setExportAction] = React.useState<
    (() => Promise<void>) | null
  >(null);
  const registerExportAction = React.useCallback(
    (action: (() => Promise<void>) | null) => setExportAction(() => action),
    [],
  );

  // Keyboard shortcut for Undo / Redo
  React.useEffect(() => {
    const handleHistoryShortcut = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "z")
        return;
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
      )
        return;
      event.preventDefault();
      if (event.shiftKey) historyActionsRef.current.redo();
      else historyActionsRef.current.undo();
    };
    window.addEventListener("keydown", handleHistoryShortcut);
    return () => window.removeEventListener("keydown", handleHistoryShortcut);
  }, []);

  // Sources are a reusable data library, independent of document pages.
  const availableCollections = [
    ...new Map(
      [
        ...collections,
        ...Object.values(props.data ? {} : loadedSources).flatMap((source) =>
          source?.type === "collection" ? [source.item] : [],
        ),
      ].map((item) => [item.id, item]),
    ).values(),
  ];
  const availableProducts = [
    ...new Map(
      [
        ...products,
        ...Object.values(props.data ? {} : loadedSources).flatMap((source) =>
          source?.type === "product" ? [source.item] : [],
        ),
      ].map((item) => [item.id, item]),
    ).values(),
  ];
  const sourceCatalog = props.sourceCatalog ?? {
    products,
    collections: collections.map((item) => ({
      ...item,
      productCount: item.products.length,
    })),
  };
  const sourceCollections = availableCollections.filter((item) =>
    sources.some(
      (source) => source.type === "collection" && source.id === item.id,
    ),
  );
  const sourceProducts = [
    ...new Map(
      [
        ...availableProducts.filter((item) =>
          sources.some(
            (source) => source.type === "product" && source.id === item.id,
          ),
        ),
        ...sourceCollections.flatMap((item) => item.products),
      ].map((item) => {
        const category = categories.find(
          (candidate) => candidate.id === item.categoryId,
        );
        return [
          item.id,
          {
            ...item,
            categoryParentName: category?.parentName ?? item.categoryParentName,
            categoryIcon: category?.iconSvg ?? item.categoryIcon,
          },
        ] as const;
      }),
    ).values(),
  ];
  const onlineAssets = [
    ...sourceCollections
      .filter((item) => item.featuredImage)
      .map((item) => ({
        id: "collection-" + item.id,
        name: item.title,
        url: item.featuredImage!,
      })),
    ...sourceProducts
      .filter((item) => item.image)
      .map((item) => ({
        id: item.id,
        name: item.name,
        url: item.image,
      })),
  ];

  // A new document always starts with one independent page.
  const basePages = React.useMemo<BannerPage[]>(() => {
    const templateId =
      props.initialTemplateId ?? getDefaultBannerTemplateIdForLayout("content");
    const template = getBannerTemplate(templateId);
    const defaults = getBannerTemplateInputDefaults(template);
    return [
      {
        ...(defaults.page as Partial<BannerPage>),
        id: "page-start",
        templateId,
        type: template?.role ?? "content",
        label: "Halaman 1",
        title: String(defaults.page.title ?? ""),
        image: String(defaults.page.image ?? ""),
        code: "",
        featuredProducts: [],
        pageNumber: 1,
        totalPages: 1,
        backgroundColor: String(defaults.page.backgroundColor ?? "#f3f3f1"),
        highlightColor: String(defaults.page.highlightColor ?? "#292929"),
        zoom: 1,
        offsetX: 0,
        offsetY: 0,
        designLayers: [],
        templateValues: defaults.templateValues,
      },
    ];
  }, [props.initialTemplateId]);

  // Computed final active pages list
  const pages = React.useMemo(() => {
    return numberStudioPages(
      (documentPages ?? basePages).map((page) =>
        applyStudioPageDraft(page, drafts[page.id] ?? {}, localImages[page.id]),
      ),
    );
  }, [basePages, documentPages, drafts, localImages]);

  const basePagesRef = React.useRef(basePages);
  basePagesRef.current = basePages;

  // Restore the owning Lab project's initial IndexedDB snapshot on mount.
  React.useEffect(() => {
    const saved = props.initialDocument;
    setLocalAssets(props.initialAssets ?? []);
    setAssetsRestored(true);
    if (!saved) {
      setActivePageId(basePagesRef.current.at(0)?.id ?? "");
      return;
    }
    setSources(saved.sources ?? (saved.selection ? [saved.selection] : []));
    setComposition(saved.composition ?? emptyDocumentPlan());
    setSelection(saved.selection);
    setActivePageId(saved.activePageId);
    setDocumentPages(saved.pages);
  }, [storageKey, assetsStorageKey]);

  const activePage = pages.find((page) => page.id === activePageId) || pages[0];
  const designLayers = activePage.designLayers ?? [];
  const selectedDesignObject = designLayers
    .flatMap((layer) => layer.objects)
    .find((object) => object.id === selectedObjectId);

  // Keep activePageId valid
  React.useEffect(() => {
    if (
      activePageId &&
      pages.length &&
      !pages.some((page) => page.id === activePageId)
    ) {
      setActivePageId(pages[0].id);
    }
  }, [pages, activePageId]);

  // Record history snapshot (debounced)
  React.useEffect(() => {
    if (!pages.length) return;
    const snapshot: HistorySnapshot = { pages, activePageId: activePage.id };
    const serialized = JSON.stringify(snapshot);
    const history = historyRef.current;
    history.latest = snapshot;
    if (history.baseline === null) {
      history.baseline = serialized;
      return;
    }
    if (history.skipNext) {
      history.skipNext = false;
      history.pending = null;
      if (history.timer !== null) window.clearTimeout(history.timer);
      history.timer = null;
      history.baseline = serialized;
      return;
    }
    if (history.baseline === serialized) return;
    if (!history.pending) {
      try {
        history.pending = JSON.parse(history.baseline) as HistorySnapshot;
      } catch {
        history.pending = null;
      }
    }
    if (history.timer !== null) window.clearTimeout(history.timer);
    history.timer = window.setTimeout(() => {
      if (history.pending) {
        history.past.push(history.pending);
        if (history.past.length > 25) {
          history.past.splice(0, history.past.length - 25);
        }
      }
      history.pending = null;
      history.future = [];
      history.baseline = JSON.stringify(history.latest);
      history.timer = null;
      setHistoryState({
        undo: history.past.length,
        redo: history.future.length,
      });
    }, 350);
  }, [pages, activePage.id]);

  // Lab saves complete documents and local assets into the owning IndexedDB project.
  const saveCallback = React.useRef(props.onSave);
  saveCallback.current = props.onSave;
  const savedContent = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (!props.initiallyUnsaved) setSaveState(state => state === "idle" ? "saved" : state);
  }, [props.initiallyUnsaved]);
  React.useEffect(() => {
    if (!assetsRestored || !pages.length || !saveCallback.current) return;
    const saved: SavedStudio = {
      composition,
      version: 1,
      selection,
      sources,
      templateId: activePage.templateId,
      activePageId: activePage.id,
      pages,
    };
    // Opening panels and moving between pages do not change document content.
    const content = JSON.stringify({ pages, localAssets, composition, sources });
    if (savedContent.current === null) {
      savedContent.current = content;
      return;
    }
    if (savedContent.current === content) return;
    savedContent.current = content;
    let cancelled = false;
    setSaveState("saving");
    void saveCallback
      .current(saved, localAssets)
      .then(() => {
        if (!cancelled) setSaveState("saved");
      })
      .catch(() => {
        if (!cancelled) setSaveState("error");
      });
    return () => {
      cancelled = true;
    };
  }, [
    pages,
    selection,
    sources,
    activePage.id,
    activePage.templateId,
    localAssets,
    assetsRestored,
    composition,
  ]);

  // Cleanup object URLs on unmount
  const localImagesRef = React.useRef(localImages);
  localImagesRef.current = localImages;
  React.useEffect(() => {
    return () => {
      Object.values(localImagesRef.current).forEach((url) => {
        if (url.startsWith("blob:")) URL.revokeObjectURL(url);
      });
    };
  }, []);

  // Page mutation actions
  const setPageDraft = (values: PageDraft) => {
    setDrafts((previous) => ({
      ...previous,
      [activePage.id]: { ...previous[activePage.id], ...values },
    }));
  };

  const setDesignLayers = (nextLayers: BannerDesignLayer[]) => {
    setPageDraft({ designLayers: nextLayers });
  };

  const addDesignObject = (
    type: BannerDesignObject["type"],
    image?: { url: string; name: string },
    preset?: Partial<BannerDesignObject>,
  ) => {
    setSidebarMode(
      type === "text" ? "text" : type === "image" ? "assets" : "shapes",
    );
    const object: BannerDesignObject = {
      id: `object-${crypto.randomUUID()}`,
      type,
      name:
        type === "text"
          ? "Teks baru"
          : type === "rect" || type === "ellipse"
            ? type === "ellipse"
              ? "Lingkaran"
              : "Persegi panjang"
            : image?.name || "Gambar",
      x: 140,
      y: 160,
      width:
        type === "text"
          ? 520
          : type === "image"
            ? 360
            : type === "ellipse"
              ? 220
              : 300,
      height:
        type === "text"
          ? 100
          : type === "image"
            ? 360
            : type === "ellipse"
              ? 220
              : 180,
      text: type === "text" ? "Teks baru" : undefined,
      fontSize: type === "text" ? 64 : undefined,
      fill: type === "rect" || type === "ellipse" ? "#d6d3d1" : "#171717",
      image: type === "image" ? image?.url : undefined,
      ...preset,
    };
    const layer: BannerDesignLayer = {
      ...object,
      name: object.name,
      visible: true,
      locked: false,
      objects: [object],
    };
    setDesignLayers([...designLayers, layer]);
    setSelectedObjectId(object.id);
  };

  const selectCanvasObject = (objectId: string | null) => {
    setSelectedObjectId(objectId);
    const object = designLayers
      .flatMap((layer) => layer.objects)
      .find((item) => item.id === objectId);
    if (!object) return;
    setSidebarModeState(
      object.type === "text"
        ? "text"
        : object.type === "image"
          ? "assets"
          : "shapes",
    );
  };

  const updateDesignObject = (
    objectId: string,
    values: Partial<BannerDesignObject>,
  ) => {
    setDesignLayers(
      designLayers.map((layer) => ({
        ...layer,
        objects: layer.objects.map((object) =>
          object.id === objectId ? { ...object, ...values } : object,
        ),
      })),
    );
  };

  const moveDesignLayer = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= designLayers.length) return;
    const next = [...designLayers];
    [next[index], next[target]] = [next[target], next[index]];
    setDesignLayers(next);
  };

  const moveDesignLayerTo = (sourceId: string, targetId: string) => {
    if (sourceId === targetId) return;
    const sourceIndex = designLayers.findIndex(
      (layer) => layer.id === sourceId,
    );
    const targetIndex = designLayers.findIndex(
      (layer) => layer.id === targetId,
    );
    if (sourceIndex < 0 || targetIndex < 0) return;
    const next = [...designLayers];
    const [source] = next.splice(sourceIndex, 1);
    next.splice(targetIndex, 0, source);
    setDesignLayers(next);
  };

  const deleteDesignLayer = (layerId: string) => {
    const layer = designLayers.find((item) => item.id === layerId);
    setDesignLayers(designLayers.filter((item) => item.id !== layerId));
    if (layer?.objects.some((item) => item.id === selectedObjectId)) {
      setSelectedObjectId(null);
    }
  };

  const restoreHistorySnapshot = (snapshot: HistorySnapshot) => {
    const history = historyRef.current;
    history.skipNext = true;
    history.pending = null;
    if (history.timer !== null) window.clearTimeout(history.timer);
    history.timer = null;
    history.baseline = JSON.stringify(snapshot);
    setDocumentPages(snapshot.pages);
    setDrafts({});
    setLocalImages({});
    setActivePageId(snapshot.activePageId);
    setHistoryState({ undo: history.past.length, redo: history.future.length });
  };

  const undo = () => {
    const history = historyRef.current;
    if (history.timer !== null) {
      window.clearTimeout(history.timer);
      history.timer = null;
      if (history.pending) {
        history.past.push(history.pending);
        if (history.past.length > 25) {
          history.past.splice(0, history.past.length - 25);
        }
      }
      history.pending = null;
    }
    const previous = history.past.pop();
    const current = history.latest;
    if (!previous || !current) return;
    history.future.push(current);
    restoreHistorySnapshot(previous);
  };

  const redo = () => {
    const history = historyRef.current;
    const next = history.future.pop();
    const current = history.latest;
    if (!next || !current) return;
    history.past.push(current);
    if (history.past.length > 25) {
      history.past.splice(0, history.past.length - 25);
    }
    restoreHistorySnapshot(next);
  };

  historyActionsRef.current = { undo, redo };

  const formatTitle = () => {
    const marker = "*";
    const textarea = titleRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const title = activePage.title;
    const selected = title.slice(start, end);
    const wrapped =
      start >= marker.length &&
      title.slice(start - marker.length, start) === marker &&
      title.slice(end, end + marker.length) === marker &&
      title[start - 2] !== "*" &&
      title[end + 1] !== "*";
    const value = wrapped
      ? title.slice(0, start - marker.length) +
        selected +
        title.slice(end + marker.length)
      : title.slice(0, start) +
        marker +
        (selected || "teks") +
        marker +
        title.slice(end);
    if (value.length > 100) return;
    setPageDraft({ title: value });
    const selectionStart = wrapped
      ? start - marker.length
      : start + marker.length;
    window.requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(
        selectionStart,
        selectionStart + (selected || "teks").length,
      );
    });
  };

  const handleFileUpload = async (file: File) => {
    if (!file.type.startsWith("image/")) return;
    try {
      if (props.onUploadAsset) {
        const cdnUrl = await props.onUploadAsset(file);
        const asset: LocalBannerAsset = {
          id: crypto.randomUUID(),
          name: file.name,
          image: cdnUrl,
        };
        setLocalAssets((previous) => [asset, ...previous].slice(0, 16));
        setPageDraft({ image: cdnUrl });
        return;
      }
      const image = await compressBannerImage(file);
      const asset: LocalBannerAsset = {
        id: crypto.randomUUID(),
        name: file.name,
        image,
      };
      setLocalAssets((previous) => [asset, ...previous].slice(0, 16));
      setPageDraft({ image });
    } catch {
      setSaveState("error");
    }
  };

  const chooseTarget = (type: "product" | "collection", id: string) => {
    if (!sources.some((item) => item.type === type && item.id === id))
      loadSource({ type, id });
    setSources((current) =>
      current.some((item) => item.type === type && item.id === id)
        ? current.filter((item) => item.type !== type || item.id !== id)
        : [...current, { type, id }],
    );
  };

  const updateDocumentPages = (nextPages: BannerPage[]) => {
    setDocumentPages(nextPages);
    setActivePageId((current) =>
      nextPages.some((page) => page.id === current)
        ? current
        : (nextPages[0]?.id ?? ""),
    );
  };

  const [sourceGenerationError, setSourceGenerationError] = React.useState("");
  const processedSourceRequest = React.useRef<string | null>(null);
  const commitSourcePages = (
    generated: BannerPage[],
    items: StudioLoadedSource[],
  ) => {
    const untouchedStarter =
      props.replaceStarterOnDataImport &&
      pages.length === 1 &&
      pages[0].id === "page-start" &&
      Object.keys(drafts).length === 0 &&
      !designLayers.length &&
      JSON.stringify(pages) ===
        JSON.stringify(
          numberStudioPages(
            (props.initialDocument?.pages ?? []).map((page) =>
              applyStudioPageDraft(page, {}),
            ),
          ),
        );
    const next = numberStudioPages([
      ...(untouchedStarter ? [] : pages),
      ...generated,
    ]);
    if (next.length > 100) throw new Error("Maksimal 100 halaman per dokumen.");
    setLoadedSources((current) => ({
      ...current,
      ...Object.fromEntries(
        items.map((source) => [source.type + ":" + source.item.id, source]),
      ),
    }));
    setSources((current) => [
      ...new Map(
        [
          ...current,
          ...items.map((source) => ({
            type: source.type,
            id: source.item.id,
          })),
        ].map((source) => [source.type + ":" + source.id, source]),
      ).values(),
    ]);
    updateDocumentPages(next);
    setActivePageId(generated[0].id);
    setSelectedObjectId(null);
    setMobilePanelOpen(false);
    setSourceGenerationError("");
  };
  const composeSources = (
    items: StudioLoadedSource[],
    codes: StudioShortCode[],
  ) => {
    try {
      if (!items.length)
        throw new Error("Pilih produk atau koleksi terlebih dahulu.");
      const generated = createPagesFromSources(
        items,
        codes,
        activePage.templateId,
      );
      commitSourcePages(generated, items);
    } catch (error) {
      setSourceGenerationError(
        error instanceof Error ? error.message : "Halaman gagal dibuat.",
      );
    }
  };
  const openComposer = () => {
    setSourceGenerationError("");
    if (props.data) {
      try {
        setComposition(syncPlanWithLibrary(props.data, composition));
      } catch {
        setSourceGenerationError("Periksa sumber yang sudah tidak tersedia.");
      }
    }
    setMobilePanelOpen(false);
    setComposerOpen(true);
  };
  const applyComposition = () => {
    try {
      if (!props.data) throw new Error("Data produk belum tersedia.");
      const generated = createPlannedPages(props.data, composition);
      const resolved = resolveFormaData(props.data);
      const items: StudioLoadedSource[] = [
        ...resolved.products
          .filter((p) =>
            composition.entries.some(
              (e) => e.type === "product" && e.id === p.id,
            ),
          )
          .map((item) => ({ type: "product" as const, item })),
        ...resolved.collections
          .filter((c) =>
            composition.entries.some(
              (e) => e.type === "cover" && e.id === c.id,
            ),
          )
          .map((item) => ({ type: "collection" as const, item })),
      ];
      commitSourcePages(generated, items);
      setComposerOpen(false);
      return true;
    } catch (error) {
      setSourceGenerationError(
        error instanceof Error ? error.message : "Dokumen gagal disusun.",
      );
      return false;
    }
  };
  React.useEffect(() => {
    const request = props.sourceRequest;
    if (!request || processedSourceRequest.current === request.id) return;
    processedSourceRequest.current = request.id;
    try {
      const resolved = resolveFormaData(request.data);
      const items = request.sources.map((source): StudioLoadedSource => {
        if (source.type === "product") {
          const item = resolved.products.find((item) => item.id === source.id);
          if (item) return { type: "product", item };
        } else {
          const item = resolved.collections.find(
            (item) => item.id === source.id,
          );
          if (item) return { type: "collection", item };
        }
        throw new Error("Sumber tidak ditemukan dalam data Forma.");
      });
      composeSources(items, resolved.shortCodes);
    } catch {
      setSourceGenerationError("Data sumber Forma tidak valid.");
    }
  }, [props.sourceRequest]);
  const generateSelectedSourcePages = () => {
    const items: StudioLoadedSource[] = [];
    for (const source of sources) {
      if (source.type === "product") {
        const item = availableProducts.find((item) => item.id === source.id);
        if (item) items.push({ type: "product", item });
      } else {
        const item = availableCollections.find((item) => item.id === source.id);
        if (item) items.push({ type: "collection", item });
      }
    }
    if (items.length !== sources.length) {
      setSourceGenerationError("Data sumber belum lengkap. Coba muat kembali.");
      return;
    }
    composeSources(items, shortCodes);
  };

  const addPage = (options?: AddPageOptions) => {
    const id = `page-${crypto.randomUUID()}`;
    const pageType: AddPageType = options?.type ?? "content";
    const insertIndex = pages.findIndex((page) => page.id === activePage.id);
    const nextIndex = insertIndex >= 0 ? insertIndex + 1 : pages.length;

    let nextPage: BannerPage;

    if (pageType === "product") {
      const templateId = getDefaultBannerTemplateIdForLayout("product");
      const templateDefaults = getBannerTemplateInputDefaults(
        getBannerTemplate(templateId),
      );
      const targetProduct = options?.productId
        ? sourceProducts.find((p) => p.id === options.productId)
        : undefined;

      nextPage = {
        id,
        templateId,
        type: "product",
        label: targetProduct ? targetProduct.name : `Halaman ${nextIndex + 1}`,
        title:
          targetProduct?.name ||
          String(templateDefaults.page.title ?? "Produk Pilihan"),
        image: targetProduct?.image || "",
        categoryLabel: targetProduct?.categoryName || "PRODUK PILIHAN",
        product: targetProduct,
        featuredProducts: [],
        pageNumber: nextIndex + 1,
        totalPages: pages.length + 1,
        backgroundColor: String(
          templateDefaults.page.backgroundColor ?? "#f3f3f1",
        ),
        highlightColor: String(
          templateDefaults.page.highlightColor ?? "#292929",
        ),
        zoom: 1,
        offsetX: 0,
        offsetY: 0,
        code: targetProduct
          ? sourceShortCode(shortCodes, "product", targetProduct.id)
          : "",
        designLayers: [],
        templateValues: templateDefaults.templateValues,
      };
    } else if (pageType === "cover") {
      const templateId = getDefaultBannerTemplateIdForLayout("cover");
      const templateDefaults = getBannerTemplateInputDefaults(
        getBannerTemplate(templateId),
      );

      nextPage = {
        id,
        templateId,
        type: "cover",
        label: `Halaman ${nextIndex + 1} (Sampul)`,
        title: options?.title ?? String(templateDefaults.page.title ?? ""),
        image: options?.image ?? "",
        categoryLabel: "EDITORIAL",
        product: undefined,
        featuredProducts: [],
        pageNumber: nextIndex + 1,
        totalPages: pages.length + 1,
        backgroundColor: String(
          templateDefaults.page.backgroundColor ?? "#f3f3f1",
        ),
        highlightColor: String(
          templateDefaults.page.highlightColor ?? "#292929",
        ),
        zoom: 1,
        offsetX: 0,
        offsetY: 0,
        code: "",
        designLayers: [],
        templateValues: templateDefaults.templateValues,
      };
    } else {
      const templateId = getDefaultBannerTemplateIdForLayout("content");
      const templateDefaults = getBannerTemplateInputDefaults(
        getBannerTemplate(templateId),
      );
      nextPage = {
        ...basePages[0],
        id,
        templateId,
        type: "content",
        label: "Halaman " + (nextIndex + 1),
        title: options?.title ?? "",
        image: options?.image ?? "",
        templateValues: templateDefaults.templateValues,
        hiddenLayers:
          pageType === "blank"
            ? [...(getBannerTemplate(templateId)?.layers ?? [])]
            : [],
      };
    }

    const nextPages = [
      ...pages.slice(0, nextIndex),
      nextPage,
      ...pages.slice(nextIndex),
    ].map((page, index, all) => ({
      ...page,
      pageNumber: index + 1,
      totalPages: all.length,
    }));
    updateDocumentPages(nextPages);
    setActivePageId(id);
  };

  const duplicatePage = () => {
    const id = `page-${crypto.randomUUID()}`;
    const nextPage: BannerPage = {
      ...activePage,
      id,
      label: `${activePage.label} (Salinan)`,
      pageNumber: activePage.pageNumber + 1,
      designLayers: activePage.designLayers?.map((layer) => ({
        ...layer,
        id: `layer-${crypto.randomUUID()}`,
        objects: layer.objects.map((object) => ({
          ...object,
          id: `object-${crypto.randomUUID()}`,
        })),
      })),
    };
    const insertIndex = pages.findIndex((page) => page.id === activePage.id);
    const nextIndex = insertIndex >= 0 ? insertIndex + 1 : pages.length;
    const nextPages = [
      ...pages.slice(0, nextIndex),
      nextPage,
      ...pages.slice(nextIndex),
    ].map((page, index, all) => ({
      ...page,
      pageNumber: index + 1,
      totalPages: all.length,
    }));
    updateDocumentPages(nextPages);
    setActivePageId(id);
  };

  const movePage = (offset: -1 | 1) => {
    const from = pages.findIndex((page) => page.id === activePage.id);
    const to = from + offset;
    if (to < 0 || to >= pages.length) return;
    const nextPages = [...pages];
    [nextPages[from], nextPages[to]] = [nextPages[to], nextPages[from]];
    const normalized = nextPages.map((page, index, all) => ({
      ...page,
      pageNumber: index + 1,
      totalPages: all.length,
    }));
    updateDocumentPages(normalized);
  };

  const deletePage = () => {
    let nextPages: BannerPage[] = pages.filter(
      (page) => page.id !== activePage.id,
    );

    // NEVER allow the document to become empty!
    if (nextPages.length === 0) {
      const id = `page-${crypto.randomUUID()}`;
      const newPage: BannerPage = { ...basePages[0], id };
      nextPages = [newPage];
    } else {
      nextPages = nextPages.map((page, index, all) => ({
        ...page,
        pageNumber: index + 1,
        totalPages: all.length,
      }));
    }

    setDrafts((previous) => {
      const next = { ...previous };
      delete next[activePage.id];
      return next;
    });
    const localImage = localImages[activePage.id];
    if (localImage && localImage.startsWith("blob:"))
      URL.revokeObjectURL(localImage);
    setLocalImages((previous) => {
      const next = { ...previous };
      delete next[activePage.id];
      return next;
    });

    updateDocumentPages(nextPages);
    const newActiveIndex = Math.min(
      activePage.pageNumber - 1,
      nextPages.length - 1,
    );
    setActivePageId(nextPages[Math.max(0, newActiveIndex)].id);
  };

  const applyTemplate = (id: BannerTemplateId, allPages = false) => {
    const template = BANNER_TEMPLATES.find((item) => item.id === id);
    if (!template) return;
    const pageLayout = template.pageLayouts.includes(activePage.type)
      ? activePage.type
      : template.pageLayouts[0];
    const inputDefaults = getBannerTemplateInputDefaults(template);
    const templateValues = inputDefaults.templateValues;
    const nextPages = allPages
      ? pages.map((page) => ({
          ...page,
          ...(page.type === pageLayout
            ? {
                templateId: id,
                hiddenLayers: [],
                templateValues: { ...templateValues, ...page.templateValues },
              }
            : {}),
        }))
      : pages.map((page) =>
          page.id === activePage.id
            ? {
                ...page,
                templateId: id,
                hiddenLayers: [],
                type: pageLayout,
                templateValues: { ...templateValues, ...page.templateValues },
              }
            : page,
        );
    updateDocumentPages(nextPages);
    setDrafts({});
    setSidebarMode("design");
  };

  const exportAllPages = async () => {
    if (!pages.length) return;
    setExporting(true);
    try {
      await downloadAllPagesAsPng(pages, 1);
    } catch {
      setSaveState("error");
    } finally {
      setExporting(false);
    }
  };

  const resetStudio = (confirmed = false) => {
    if (
      !confirmed &&
      typeof window !== "undefined" &&
      !window.confirm(
        "Atur ulang studio? Semua perubahan halaman akan dikembalikan ke awal.",
      )
    ) {
      return;
    }
    setDocumentPages(null);
    setDrafts({});
    setLocalImages({});
    setSelection(null);
    setSources([]);
    setComposition(emptyDocumentPlan());
  };

  return {
    // State
    mobilePanelOpen,
    data: props.data,
    composition,
    setComposition,
    composerOpen,
    setComposerOpen,
    openComposer,
    applyComposition,
    setMobilePanelOpen,
    products,
    collections,
    sources,
    sourceProducts,
    sourceCollections,
    sourceCatalog,
    sourceLoadState,
    retrySource: loadSource,
    shortCodes,
    pages,
    activePage,
    activePageId,
    selection,
    targetType,
    sidebarMode,
    query,
    selectedObjectId,
    selectedDesignObject,
    draggedLayerId,
    designLayers,
    zoomFactor,
    zoomPercent,
    isFullscreen,
    canScrollPagesLeft,
    canScrollPagesRight,
    onlineAssets,
    localAssets,
    exporting,
    saveState,
    historyState,
    exportAction,

    sourceActions: props.sourceActions,
    sourceImport: props.sourceImport,
    sourceGenerationError,
    generateSelectedSourcePages,

    // Refs
    workspaceRef,
    pageStripRef,
    thumbnailStagesRef,
    uploadRef,
    titleRef,

    // Actions
    setSelection,
    chooseTarget,
    setTargetType,
    setSidebarMode,
    setQuery,
    setActivePageId,
    setSelectedObjectId,
    setDraggedLayerId,
    setZoomFactor,
    setZoomPercent,
    setIsFullscreen,
    setCanScrollPagesLeft,
    setCanScrollPagesRight,
    setPageDraft,
    setDesignLayers,
    addDesignObject,
    selectCanvasObject,
    updateDesignObject,
    moveDesignLayer,
    moveDesignLayerTo,
    deleteDesignLayer,
    undo,
    redo,
    formatTitle,
    handleFileUpload,
    addPage,
    duplicatePage,
    movePage,
    deletePage,
    applyTemplate,
    exportAllPages,
    setLocalAssets,
    setExporting,
    registerExportAction,
    resetStudio,
  };
}

export type StudioState = ReturnType<typeof useStudioState>;
