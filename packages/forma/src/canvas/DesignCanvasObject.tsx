import * as React from "react";
import {
  Image as KonvaImage,
  Ellipse as KonvaEllipse,
  Rect,
  Text,
} from "react-konva";
import type Konva from "konva";
import { getOptimizedImageUrl } from "@evetry/ui/lib/utils";
import { BANNER_CANVAS } from "../templates/banner-templates";
import type { BannerDesignObject } from "../studio-types";
import { getDesignTextFontStyle } from "../studio-document";
import { loadImage } from "./image-loader";
import { BANNER_FONT } from "./TemplateRenderer";

const WIDTH = BANNER_CANVAS.width;
const HEIGHT = BANNER_CANVAS.height;

export function DesignCanvasObject({
  object,
  draggable,
  selected,
  onSelect,
  nodeRef,
  onDragEnd,
  onDragMove,
  resolvedImages,
}: {
  object: BannerDesignObject;
  draggable: boolean;
  selected: boolean;
  onSelect: () => void;
  nodeRef: (node: Konva.Node | null) => void;
  onDragEnd: (x: number, y: number) => void;
  onDragMove: (x: number, y: number) => void;
  resolvedImages?: ReadonlyMap<string, HTMLImageElement | undefined>;
}) {
  const [image, setImage] = React.useState<HTMLImageElement>();

  React.useEffect(() => {
    if (resolvedImages) return;
    if (object.type !== "image" || !object.image) {
      setImage(undefined);
      return;
    }
    let cancelled = false;
    const source = object.image.startsWith("data:image/")
      ? object.image
      : getOptimizedImageUrl(object.image, {
          width: object.width,
          height: object.height,
          quality: 90,
        });
    void loadImage(source)
      .then((loaded) => {
        if (!cancelled) setImage(loaded);
      })
      .catch(() => {
        if (!cancelled) setImage(undefined);
      });
    return () => {
      cancelled = true;
    };
  }, [object.type, object.image, object.width, object.height, resolvedImages]);

  const common = {
    x: object.x,
    y: object.y,
    width: object.width,
    height: object.height,
    rotation: object.rotation ?? 0,
    draggable,
    onClick: onSelect,
    onTap: onSelect,
    onDragEnd: (event: Konva.KonvaEventObject<DragEvent>) => {
      onDragMove(-1000, -1000);
      const snap = (value: number, targets: number[]) => {
        const candidate = targets.find(
          (target) => Math.abs(target - value) <= 14,
        );
        return candidate ?? value;
      };
      const x = snap(event.target.x(), [
        56,
        (WIDTH - object.width) / 2,
        WIDTH - object.width - 56,
      ]);
      const y = snap(event.target.y(), [
        56,
        (HEIGHT - object.height) / 2,
        HEIGHT - object.height - 56,
      ]);
      event.target.position({ x, y });
      onDragEnd(x, y);
    },
    onDragMove: (event: Konva.KonvaEventObject<DragEvent>) => {
      onDragMove(event.target.x(), event.target.y());
    },
    opacity: object.opacity ?? 1,
    ref: nodeRef,
    shadowColor: selected ? "#171717" : undefined,
    shadowBlur: selected ? 8 : 0,
    shadowOpacity: selected ? 0.18 : 0,
  };

  if (object.type === "text")
    return (
      <Text
        {...common}
        text={object.text ?? "Teks baru"}
        fontFamily={BANNER_FONT}
        fontSize={object.fontSize ?? 64}
        fontStyle={getDesignTextFontStyle(object)}
        align={object.textAlign ?? "left"}
        fill={object.fill ?? "#171717"}
        wrap="word"
      />
    );
  if (object.type === "rect")
    return (
      <Rect
        {...common}
        fill={object.fill ?? "#d6d3d1"}
        stroke={object.stroke}
        strokeWidth={object.strokeWidth ?? 0}
        cornerRadius={object.cornerRadius ?? 0}
      />
    );
  if (object.type === "ellipse")
    return (
      <KonvaEllipse
        {...common}
        radiusX={object.width / 2}
        radiusY={object.height / 2}
        fill={object.fill ?? "#d6d3d1"}
        stroke={object.stroke}
        strokeWidth={object.strokeWidth ?? 0}
      />
    );
  const resolvedImage = resolvedImages ? resolvedImages.get(object.id) : image;
  return resolvedImage ? (
    <KonvaImage {...common} image={resolvedImage} />
  ) : null;
}
