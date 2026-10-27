import { createElement, useLayoutEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { Layer, Stage } from "react-konva";
import type Konva from "konva";
import type { BannerPage } from "../studio-types";
import { BANNER_CANVAS } from "../templates/banner-templates";
import { BannerArtwork } from "../canvas/TemplateRenderer";
import { DesignCanvasObject } from "../canvas/DesignCanvasObject";
import { loadArtworkAssets } from "../canvas/artwork-assets";

export interface RenderCanvasOptions {
  /** 1 = 1080x1350, 2 = 2160x2700 (Retina HD), 3 = 3240x4050 */
  scale?: number;
}

export const preloadPageExportAssets = loadArtworkAssets;
const noop = () => {};

function ExportArtwork({
  page,
  assets,
  onReady,
}: {
  page: BannerPage;
  assets: Awaited<ReturnType<typeof loadArtworkAssets>>;
  onReady: (stage: Konva.Stage) => void;
}) {
  const stageRef = useRef<Konva.Stage>(null);
  // Stage commits its Konva children in a layout effect before this parent runs.
  useLayoutEffect(() => {
    if (stageRef.current) onReady(stageRef.current);
  }, [onReady]);
  return createElement(
    Stage,
    {
      ref: stageRef,
      width: BANNER_CANVAS.width,
      height: BANNER_CANVAS.height,
      listening: false,
    },
    createElement(
      Layer,
      { listening: false },
      createElement(BannerArtwork, {
        page,
        images: assets.images,
        logo: assets.logo,
        templateImages: assets.templateImages,
      }),
    ),
    ...(page.designLayers ?? []).map((layer) =>
      createElement(
        Layer,
        {
          key: layer.id,
          visible: layer.visible,
          listening: false,
        },
        ...layer.objects.map((object) =>
          createElement(DesignCanvasObject, {
            key: object.id,
            object,
            resolvedImages: assets.designImages,
            draggable: false,
            selected: false,
            onSelect: noop,
            nodeRef: noop,
            onDragEnd: noop,
            onDragMove: noop,
          }),
        ),
      ),
    ),
  );
}

/** Render the same artwork and design components as the preview at export resolution. */
export async function renderPageToCanvas(
  page: BannerPage,
  options: RenderCanvasOptions = {},
): Promise<HTMLCanvasElement> {
  const scale = options.scale ?? 1;
  if (!Number.isFinite(scale) || scale <= 0) {
    throw new Error("Skala ekspor tidak valid.");
  }
  const assets = await loadArtworkAssets(page);
  const container = document.createElement("div");
  // A detached root keeps editor controls and selection effects out of exports.
  let resolveStage!: (stage: Konva.Stage) => void;
  let rejectStage!: (error: unknown) => void;
  const ready = new Promise<Konva.Stage>((resolve, reject) => {
    resolveStage = resolve;
    rejectStage = reject;
  });
  const root = createRoot(container, { onUncaughtError: rejectStage });
  try {
    root.render(
      createElement(ExportArtwork, { page, assets, onReady: resolveStage }),
    );
    const stage = await ready;
    stage.draw();
    return stage.toCanvas({ pixelRatio: scale });
  } finally {
    root.unmount();
    container.remove();
  }
}
