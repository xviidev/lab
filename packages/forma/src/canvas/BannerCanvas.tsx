import * as React from "react";
import { Layer, Line, Stage, Transformer } from "react-konva";
import type Konva from "konva";
import { EvetryLogo } from "@evetry/ui/components/EvetryLogo";
import { cn } from "@evetry/ui/lib/utils";
import {
  BANNER_CANVAS,
  getBannerTemplate,
} from "../templates/banner-templates";
import type { BannerDesignObject, BannerPage } from "../studio-types";
import { BannerArtwork } from "./TemplateRenderer";
import { DesignCanvasObject } from "./DesignCanvasObject";
import { useArtworkAssets } from "./BannerPageThumbnail";
import { exportPageToPngBlob } from "../engine/export-service";

const WIDTH = BANNER_CANVAS.width;
const HEIGHT = BANNER_CANVAS.height;

export function BannerCanvas({
  page,
  selectedObjectId,
  onSelectObject,
  zoomFactor,
  onZoomStatusChange,
  onPageUpdate,
  onExportReady,
  onExportingChange,
}: {
  page: BannerPage;
  selectedObjectId: string | null;
  onSelectObject: (objectId: string | null) => void;
  zoomFactor: number;
  onZoomStatusChange: (zoomPercent: number) => void;
  onPageUpdate: (values: Partial<BannerPage>) => void;
  onExportReady: (action: (() => Promise<void>) | null) => void;
  onExportingChange: (exporting: boolean) => void;
}) {
  const stageRef = React.useRef<Konva.Stage>(null);
  const objectRefs = React.useRef(new Map<string, Konva.Node>());
  const transformerRefs = React.useRef(new Map<string, Konva.Transformer>());
  const viewportRef = React.useRef<HTMLDivElement>(null);
  const dragRef = React.useRef<{
    x: number;
    y: number;
    offsetX: number;
    offsetY: number;
  } | null>(null);
  const [viewportSize, setViewportSize] = React.useState({
    width: 0,
    height: 0,
  });
  const [error, setError] = React.useState("");
  const [alignmentGuides, setAlignmentGuides] = React.useState<{
    vertical: number[];
    horizontal: number[];
  }>({ vertical: [], horizontal: [] });
  const assets = useArtworkAssets(page);

  React.useEffect(() => {
    const selectedNode = selectedObjectId
      ? objectRefs.current.get(selectedObjectId)
      : undefined;
    for (const [layerId, transformer] of transformerRefs.current) {
      const layer = page.designLayers?.find((item) => item.id === layerId);
      transformer.nodes(
        layer?.objects.some((item) => item.id === selectedObjectId) &&
          layer.visible &&
          !layer.locked
          ? [selectedNode].filter((node): node is Konva.Node => !!node)
          : [],
      );
      transformer.getLayer()?.batchDraw();
    }
  }, [selectedObjectId, page.designLayers]);

  const updateDesignObject = (
    objectId: string,
    values: Partial<BannerDesignObject>,
  ) => {
    onPageUpdate({
      designLayers: (page.designLayers ?? []).map((layer) => ({
        ...layer,
        objects: layer.objects.map((object) =>
          object.id === objectId ? { ...object, ...values } : object,
        ),
      })),
    });
  };

  React.useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const observer = new ResizeObserver(([entry]) => {
      setViewportSize({
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      });
    });
    observer.observe(viewport);
    return () => observer.disconnect();
  }, []);

  const fitZoom =
    viewportSize.width > 0 && viewportSize.height > 0
      ? Math.min(
          viewportSize.width / WIDTH,
          viewportSize.height / HEIGHT,
          720 / WIDTH,
          1,
        )
      : 0.4;
  const zoom = fitZoom * zoomFactor;
  const stageWidth = Math.round(WIDTH * zoom);
  const stageHeight = Math.round(HEIGHT * zoom);

  React.useEffect(() => {
    onZoomStatusChange(Math.round(zoom * 100));
  }, [zoom, onZoomStatusChange]);

  React.useEffect(() => {
    if (assets) setError("");
  }, [assets]);

  const saveBlob = (blob: Blob, name: string) => {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = name;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const exportCurrent = async () => {
    onExportingChange(true);
    setError("");
    try {
      const blob = await exportPageToPngBlob(page, 1);
      saveBlob(blob, `evetry-${page.id}.png`);
    } catch {
      setError("Banner gagal diekspor.");
    } finally {
      onExportingChange(false);
    }
  };

  const exportCurrentRef = React.useRef(exportCurrent);
  exportCurrentRef.current = exportCurrent;

  React.useEffect(() => {
    if (!assets) {
      onExportReady(null);
      return;
    }
    const requestExport = () => exportCurrentRef.current();
    onExportReady(requestExport);
    return () => onExportReady(null);
  }, [assets, onExportReady]);

  const getStagePoint = (event: Konva.KonvaEventObject<PointerEvent>) => {
    const stage = event.target.getStage();
    const bounds = stage?.container().getBoundingClientRect();
    if (!bounds) return null;
    return {
      x: ((event.evt.clientX - bounds.left) * WIDTH) / bounds.width,
      y: ((event.evt.clientY - bounds.top) * HEIGHT) / bounds.height,
    };
  };

  const onPointerDown = (event: Konva.KonvaEventObject<PointerEvent>) => {
    if (event.target !== event.target.getStage()) return;
    const point = getStagePoint(event);
    if (!point) return;
    const template = getBannerTemplate(page.templateId);
    const imageRect =
      template?.components.find((component) => component.kind === "image")
        ?.position?.[page.type] ?? template?.layouts[page.type]?.heroImage;
    if (!imageRect) return;
    const imageArea =
      point.x >= imageRect.x &&
      point.x <= imageRect.x + imageRect.width &&
      point.y >= imageRect.y &&
      point.y <= imageRect.y + imageRect.height;
    if (!imageArea) return;
    dragRef.current = {
      x: point.x,
      y: point.y,
      offsetX: page.offsetX,
      offsetY: page.offsetY,
    };
  };

  const onPointerMove = (event: Konva.KonvaEventObject<PointerEvent>) => {
    if (!dragRef.current) return;
    const point = getStagePoint(event);
    if (!point) return;
    onPageUpdate({
      offsetX: Math.max(
        -100,
        Math.min(
          100,
          dragRef.current.offsetX + (point.x - dragRef.current.x) / 2.5,
        ),
      ),
      offsetY: Math.max(
        -100,
        Math.min(
          100,
          dragRef.current.offsetY + (point.y - dragRef.current.y) / 2.5,
        ),
      ),
    });
  };

  const onPointerUp = () => {
    dragRef.current = null;
    setAlignmentGuides({ vertical: [], horizontal: [] });
  };

  return (
    <section className="flex h-full max-h-full w-full min-w-0 flex-col">
      <EvetryLogo
        id="banner-export-logo"
        aria-hidden="true"
        className="hidden fill-stone-950 text-stone-950"
      />
      <div
        ref={viewportRef}
        className={cn(
          "flex min-h-0 flex-1 overflow-auto p-0",
          stageHeight > viewportSize.height && viewportSize.height > 0
            ? "items-start"
            : "items-center",
          stageWidth > viewportSize.width && viewportSize.width > 0
            ? "justify-start"
            : "justify-center",
        )}
      >
        <div
          role="img"
          aria-label="Pratinjau banner"
          style={{ width: `${stageWidth}px`, height: `${stageHeight}px` }}
          className="max-w-none shrink-0 overflow-hidden rounded-sm shadow-xl"
        >
          {assets ? (
            <Stage
              ref={stageRef}
              width={stageWidth}
              height={stageHeight}
              style={{ touchAction: "none", cursor: "default" }}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              onClick={(event) => {
                if (event.target === event.target.getStage()) {
                  onSelectObject(null);
                  setAlignmentGuides({ vertical: [], horizontal: [] });
                }
              }}
            >
              <Layer scaleX={zoom} scaleY={zoom} listening={false}>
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
                  scaleX={zoom}
                  scaleY={zoom}
                >
                  {designLayer.objects.map((object) => (
                    <DesignCanvasObject
                      key={object.id}
                      object={object}
                      resolvedImages={assets.designImages}
                      draggable={!designLayer.locked}
                      selected={object.id === selectedObjectId}
                      onSelect={() => onSelectObject(object.id)}
                      nodeRef={(node) => {
                        if (node) objectRefs.current.set(object.id, node);
                        else objectRefs.current.delete(object.id);
                      }}
                      onDragEnd={(x, y) =>
                        updateDesignObject(object.id, { x, y })
                      }
                      onDragMove={(x, y) => {
                        const peers = (page.designLayers ?? [])
                          .filter((layer) => layer.visible)
                          .flatMap((layer) => layer.objects)
                          .filter((item) => item.id !== object.id);
                        const verticalTargets = [WIDTH / 2];
                        const horizontalTargets = [HEIGHT / 2];
                        peers.forEach((item) => {
                          verticalTargets.push(item.x + item.width / 2);
                          horizontalTargets.push(item.y + item.height / 2);
                        });
                        const near = (value: number, targets: number[]) =>
                          targets.filter(
                            (target) => Math.abs(value - target) < 10,
                          );
                        setAlignmentGuides({
                          vertical: near(x + object.width / 2, verticalTargets),
                          horizontal: near(
                            y + object.height / 2,
                            horizontalTargets,
                          ),
                        });
                      }}
                    />
                  ))}
                  {designLayer.objects.some(
                    (object) => object.id === selectedObjectId,
                  ) &&
                    !designLayer.locked && (
                      <Transformer
                        ref={(transformer) => {
                          if (transformer)
                            transformerRefs.current.set(
                              designLayer.id,
                              transformer,
                            );
                          else transformerRefs.current.delete(designLayer.id);
                        }}
                        rotateEnabled
                        rotateLineVisible={false}
                        rotationSnaps={[0, 45, 90, 135, 180, 225, 270, 315]}
                        rotationSnapTolerance={5}
                        anchorFill="#ffffff"
                        anchorStroke="#171717"
                        anchorStrokeWidth={1.25}
                        anchorSize={6}
                        anchorCornerRadius={1.5}
                        borderStroke="#171717"
                        borderStrokeWidth={1}
                        borderDash={[5, 4]}
                        rotateAnchorOffset={27}
                        flipEnabled={false}
                        enabledAnchors={[
                          "top-center",
                          "middle-left",
                          "middle-right",
                          "bottom-center",
                          "top-left",
                          "top-right",
                          "bottom-left",
                          "bottom-right",
                        ]}
                        anchorStyleFunc={(anchor) => {
                          const name = anchor.name().split(" ")[0];
                          if (
                            name === "top-center" ||
                            name === "bottom-center"
                          ) {
                            anchor.width(12);
                            anchor.height(8);
                            anchor.offsetX(6);
                            anchor.offsetY(4);
                            anchor.fillEnabled(false);
                            anchor.stroke("#171717");
                            anchor.strokeWidth(3);
                            anchor.lineCap("round");
                            anchor.hitStrokeWidth(12);
                            anchor.sceneFunc((context, shape) => {
                              context.beginPath();
                              context.moveTo(0, shape.height() / 2);
                              context.lineTo(shape.width(), shape.height() / 2);
                              context.strokeShape(shape);
                            });
                          } else if (
                            name === "middle-left" ||
                            name === "middle-right"
                          ) {
                            anchor.width(8);
                            anchor.height(12);
                            anchor.offsetX(4);
                            anchor.offsetY(6);
                            anchor.fillEnabled(false);
                            anchor.stroke("#171717");
                            anchor.strokeWidth(3);
                            anchor.lineCap("round");
                            anchor.hitStrokeWidth(12);
                            anchor.sceneFunc((context, shape) => {
                              context.beginPath();
                              context.moveTo(shape.width() / 2, 0);
                              context.lineTo(shape.width() / 2, shape.height());
                              context.strokeShape(shape);
                            });
                          } else if (name === "rotater") {
                            anchor.width(16);
                            anchor.height(16);
                            anchor.offsetX(8);
                            anchor.offsetY(8);
                            anchor.fill("#171717");
                            anchor.stroke("#ffffff");
                            anchor.strokeWidth(2);
                            anchor.cornerRadius(8);
                          }
                          anchor.shadowColor("#171717");
                          anchor.shadowBlur(name === "rotater" ? 5 : 3);
                          anchor.shadowOpacity(
                            name === "rotater" ? 0.18 : 0.12,
                          );
                          anchor.shadowOffset({ x: 0, y: 1 });
                        }}
                        boundBoxFunc={(oldBox, newBox) =>
                          Math.abs(newBox.width) < 24 ||
                          Math.abs(newBox.height) < 24
                            ? oldBox
                            : newBox
                        }
                        onTransformEnd={() => {
                          const node = objectRefs.current.get(
                            selectedObjectId ?? "",
                          );
                          const object = designLayer.objects.find(
                            (item) => item.id === selectedObjectId,
                          );
                          if (!node || !object) return;
                          const scaleX = node.scaleX();
                          const scaleY = node.scaleY();
                          node.scale({ x: 1, y: 1 });
                          updateDesignObject(object.id, {
                            x: node.x(),
                            y: node.y(),
                            width: Math.max(24, node.width() * scaleX),
                            height: Math.max(24, node.height() * scaleY),
                            rotation: node.rotation(),
                          });
                        }}
                      />
                    )}
                </Layer>
              ))}
              {(alignmentGuides.vertical.length > 0 ||
                alignmentGuides.horizontal.length > 0) && (
                <Layer scaleX={zoom} scaleY={zoom} listening={false}>
                  {alignmentGuides.vertical.map((x) => (
                    <Line
                      key={`vertical-${x}`}
                      points={[x, 0, x, HEIGHT]}
                      stroke="#2563eb"
                      strokeWidth={1}
                      dash={[5, 5]}
                    />
                  ))}
                  {alignmentGuides.horizontal.map((y) => (
                    <Line
                      key={`horizontal-${y}`}
                      points={[0, y, WIDTH, y]}
                      stroke="#2563eb"
                      strokeWidth={1}
                      dash={[5, 5]}
                    />
                  ))}
                </Layer>
              )}
            </Stage>
          ) : (
            <div className="grid size-full place-items-center bg-card text-xs text-muted-foreground">
              Memuat kanvas…
            </div>
          )}
        </div>
      </div>
      {error && (
        <p
          role="alert"
          className="px-1 py-2 text-center text-xs text-destructive"
        >
          {error}
        </p>
      )}
    </section>
  );
}
