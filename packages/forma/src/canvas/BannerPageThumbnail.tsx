import * as React from "react";
import { Layer, Stage } from "react-konva";
import type Konva from "konva";
import type { BannerPage } from "../studio-types";
import { getVisibleCoverProducts } from "./image-loader";
import { loadArtworkAssets } from "./artwork-assets";
import { BannerArtwork } from "./TemplateRenderer";
import { DesignCanvasObject } from "./DesignCanvasObject";

export function useArtworkAssets(page: BannerPage) {
  const [loaded, setLoaded] = React.useState<{
    key: string;
    assets: Awaited<ReturnType<typeof loadArtworkAssets>>;
  } | null>(null);

  const imageProducts =
    page.type === "cover"
      ? getVisibleCoverProducts(page)
      : page.product
        ? [page.product]
        : [];

  const assetKey = JSON.stringify({
    templateId: page.templateId,
    type: page.type,
    hiddenLayers: page.hiddenLayers,
    image: page.image,
    backgroundColor: page.backgroundColor,
    designImages: (page.designLayers ?? []).flatMap((layer) =>
      layer.objects
        .filter((object) => object.type === "image")
        .map((object) => [
          object.id,
          object.image,
          object.width,
          object.height,
        ]),
    ),
    icons: imageProducts.map((item) => [
      item.id,
      item.categoryIcon,
      page.type === "cover"
        ? ((
            page.templateValues?.coverIcons as
              Record<string, { svgData?: string }> | undefined
          )?.[item.id]?.svgData ?? page.coverIcons?.[item.id]?.svgData)
        : undefined,
    ]),
    templateValues: page.templateValues,
  });

  React.useEffect(() => {
    let cancelled = false;
    void loadArtworkAssets(page)
      .then((assets) => {
        if (!cancelled) setLoaded({ key: assetKey, assets });
      })
      .catch(() => {
        if (!cancelled) setLoaded(null);
      });
    return () => {
      cancelled = true;
    };
    // Text, crop, and zoom edits do not change the loaded image assets.
  }, [assetKey]);

  return loaded?.key === assetKey ? loaded.assets : null;
}

export function BannerPageThumbnail({
  page,
  onStageReady,
}: {
  page: BannerPage;
  onStageReady?: (stage: Konva.Stage | null) => void;
}) {
  const assets = useArtworkAssets(page);

  return (
    <span
      aria-hidden="true"
      className="block h-full max-h-full aspect-4/5 shrink-0"
    >
      {assets && (
        <Stage
          ref={onStageReady}
          width={216}
          height={270}
          style={{ width: "100%", height: "100%", display: "block" }}
        >
          <Layer scaleX={0.2} scaleY={0.2} listening={false}>
            <BannerArtwork
              page={page}
              images={assets.images}
              logo={assets.logo}
              templateImages={assets.templateImages}
            />
          </Layer>
          {(page.designLayers ?? []).map((designLayer) => (
            <Layer
              key={designLayer.id}
              visible={designLayer.visible}
              scaleX={0.2}
              scaleY={0.2}
            >
              {designLayer.objects.map((object) => (
                <DesignCanvasObject
                  key={object.id}
                  object={object}
                  resolvedImages={assets.designImages}
                  draggable={false}
                  selected={false}
                  onSelect={() => {}}
                  nodeRef={() => {}}
                  onDragEnd={() => {}}
                  onDragMove={() => {}}
                />
              ))}
            </Layer>
          ))}
        </Stage>
      )}
    </span>
  );
}
