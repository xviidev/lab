import * as React from "react";
import { Group, Image as KonvaImage, Line, Rect, Text } from "react-konva";
import type Konva from "konva";
import { formatPriceRange } from "@evetry/ui/lib/utils";
import { getBannerTemplate } from "../templates/banner-templates";
import type {
  BannerTemplateBoundValue,
  BannerTemplateDefinition,
  BannerTemplateNode,
} from "../templates/banner-templates";
import type { SceneNode } from "../templates/scene";
import type { TemplateContext } from "../templates/template-context";
import { domMeasureText } from "../templates/canvas-measure";
import { formattedText } from "../templates/formatted-text";
import { containImageBounds } from "../templates/image-fit";
import type { BannerPage, BannerProduct } from "../studio-types";
import { formatProductPageCounter } from "../studio-document";
import {
  colors,
  formatCompactPriceRange,
  getCoverProducts,
  loadImage,
} from "./image-loader";

export const BANNER_FONT = '"Space Grotesk", "Figtree Variable", sans-serif';

export type BannerArtworkProps = {
  page: BannerPage;
  images: Array<HTMLImageElement | undefined>;
  logo: HTMLImageElement;
  templateImages?: ReadonlyMap<string, HTMLImageElement | undefined>;
};

export type TemplatePage = BannerPage & {
  coverProducts: BannerProduct[];
  coverProductsEmpty: boolean;
  hasNextPage: boolean;
};

export type TemplateRenderContext = {
  page: TemplatePage;
  asset: Record<string, string | HTMLImageElement | undefined> & {
    logo: HTMLImageElement;
  };
  componentModules: NonNullable<BannerTemplateDefinition["componentModules"]>;
  item?: unknown;
  itemAlias?: string;
  templateImages?: ReadonlyMap<string, HTMLImageElement | undefined>;
};

export function createTemplateRenderContext({
  page,
  logo,
  templateImages,
}: BannerArtworkProps): TemplateRenderContext | undefined {
  const template = getBannerTemplate(page.templateId);
  if (!template?.layout) return undefined;
  const coverProducts = getCoverProducts(page);
  return {
    page: {
      ...page,
      coverProducts,
      coverProductsEmpty: coverProducts.length === 0,
      hasNextPage: page.totalPages > 1,
    },
    asset: { ...template.assets, ...getTemplatePalette(page), logo },
    componentModules: template.componentModules ?? {},
    templateImages,
  };
}

export function resolveTemplateImageSource(
  node: BannerTemplateNode,
  attrs: Record<string, unknown>,
  context: TemplateRenderContext,
) {
  const imageValue = node.image === undefined ? attrs.image : node.image;
  return typeof imageValue === "string"
    ? imageValue === "asset.logo"
      ? context.asset.logo
      : imageValue
    : resolveTemplateValue(imageValue, context);
}

export function readTemplatePath(
  context: TemplateRenderContext,
  path: string,
): unknown {
  const [root, ...parts] = path.split(".");
  let value: unknown;
  if (root === context.itemAlias || root === "item") value = context.item;
  else if (root === "page") value = context.page;
  else if (root === "product") value = context.page.product;
  else if (root === "collection") value = context.page.collection;
  else if (root === "data") value = context.page.data;
  else if (root === "templateValues") value = context.page.templateValues;
  else if (root === "asset" || root === "assets") value = context.asset;

  for (const part of parts) {
    if (!value || typeof value !== "object") return undefined;
    value = (value as Record<string, unknown>)[part];
  }
  return value;
}

export function resolveTemplateValue(
  value: unknown,
  context: TemplateRenderContext,
): unknown {
  if (Array.isArray(value))
    return value.map((item) => resolveTemplateValue(item, context));
  if (!value || typeof value !== "object" || !("bind" in value)) {
    if (value && typeof value === "object") {
      return Object.fromEntries(
        Object.entries(value).map(([key, item]) => [
          key,
          resolveTemplateValue(item, context),
        ]),
      );
    }
    return value;
  }

  const bound = value as BannerTemplateBoundValue;
  const raw = readTemplatePath(context, bound.bind);
  if (raw == null || raw === "") {
    return (bound.fallback ?? "").replace(/\{([^}]+)\}/g, (_, path: string) =>
      String(readTemplatePath(context, path) ?? ""),
    );
  }
  switch (bound.format) {
    case "uppercase":
      return String(raw).toLocaleUpperCase("id-ID");
    case "price":
      return typeof raw === "object" && "minPrice" in raw
        ? formatPriceRange(
            Number((raw as BannerProduct).minPrice),
            Number((raw as BannerProduct).maxPrice),
          )
        : "";
    case "compact-price":
      return typeof raw === "object" && "minPrice" in raw
        ? formatCompactPriceRange(
            Number((raw as BannerProduct).minPrice),
            Number((raw as BannerProduct).maxPrice),
          )
        : "";
    case "rating":
      return typeof raw === "number" ? raw.toFixed(1) : "";
    case "reviews":
      return typeof raw === "number"
        ? `${raw.toLocaleString("id-ID")} ULASAN`
        : "";
    case "counter":
      return String(raw).padStart(2, "0");
    case "product-counter":
      return formatProductPageCounter(context.page);
    default:
      return raw;
  }
}

export function TemplateRichText({
  text,
  attrs,
}: {
  text: string;
  attrs: Record<string, unknown>;
}) {
  const x = Number(attrs.x ?? 0);
  const y = Number(attrs.y ?? 0);
  const width = Number(attrs.width ?? 1000);
  const size = Number(attrs.fontSize ?? 16);
  const lineHeight = size * Number(attrs.lineHeight ?? 1.2);
  const maxLines = Math.max(
    1,
    Math.floor(Number(attrs.height ?? lineHeight) / lineHeight),
  );
  const family = String(attrs.fontFamily ?? BANNER_FONT);
  const weight = String(attrs.fontStyle ?? "600");
  const highlightFill = String(attrs.highlightFill ?? attrs.fill ?? "#171717");
  const textAttrs = { ...attrs };
  delete textAttrs.highlightFill;
  if (typeof document === "undefined")
    return <Text {...attrs} text={text.replace(/\*/g, "")} />;
  const measure = document.createElement("canvas").getContext("2d");
  if (!measure) return <Text {...attrs} text={text.replace(/\*/g, "")} />;

  const parts = text
    .split(/(?<!\*)\*([^*]+)\*(?!\*)/g)
    .filter(Boolean)
    .map((value, index) => ({
      text: value,
      highlighted: index % 2 === 1,
    }));
  const lines: Array<typeof parts> = [[]];
  let lineWidth = 0;
  let stopped = false;
  for (const part of parts) {
    const partSize = part.highlighted ? size * 1.5 : size;
    const partFamily = part.highlighted ? '"Mrs Saint Delafield"' : family;
    measure.font = `${part.highlighted ? "400" : weight} ${partSize}px ${partFamily}`;
    for (const chunk of part.text.split(/(\s+)/).filter(Boolean)) {
      const chunkWidth = measure.measureText(chunk).width;
      if (
        !/^\s+$/.test(chunk) &&
        lineWidth > 0 &&
        lineWidth + chunkWidth > width
      ) {
        if (lines.length >= maxLines) {
          stopped = true;
          break;
        }
        lines.push([]);
        lineWidth = 0;
      }
      if (/^\s+$/.test(chunk) && lineWidth === 0) continue;
      const line = lines[lines.length - 1];
      const previous = line.at(-1);
      if (previous?.highlighted === part.highlighted) previous.text += chunk;
      else line.push({ ...part, text: chunk });
      lineWidth += chunkWidth;
    }
    if (stopped) break;
  }
  const nodes: React.ReactNode[] = [];
  lines.forEach((line, lineIndex) => {
    let left = x;
    for (const [index, part] of line.entries()) {
      const partSize = part.highlighted ? size * 1.5 : size;
      const partFamily = part.highlighted ? "Mrs Saint Delafield" : family;
      const partWeight = part.highlighted ? "normal" : weight;
      measure.font = `${part.highlighted ? "400" : weight} ${partSize}px ${part.highlighted ? '"Mrs Saint Delafield"' : family}`;
      const partWidth = measure.measureText(part.text).width;
      nodes.push(
        <Text
          key={`${lineIndex}-${index}`}
          {...textAttrs}
          x={left}
          y={y + lineIndex * lineHeight - (part.highlighted ? size * 0.2 : 0)}
          width={undefined}
          height={undefined}
          text={part.text}
          fontSize={partSize}
          fontFamily={partFamily}
          fontStyle={partWeight}
          fill={
            part.highlighted ? highlightFill : String(attrs.fill ?? "#171717")
          }
          wrap="none"
          ellipsis={false}
        />,
      );
      left += partWidth;
    }
  });
  return <Group listening={false}>{nodes}</Group>;
}

export function getTemplatePalette(page: BannerPage) {
  const { safe, foreground } = colors(page.backgroundColor);
  const isLight = foreground === "#171717";
  return {
    background: safe,
    foreground,
    muted: isLight ? "#656861" : "#d6d8d4",
    rule: isLight ? "#d5d5cf" : "#555852",
    accent: /^#[\da-f]{6}$/i.test(page.highlightColor)
      ? page.highlightColor
      : "#292929",
  };
}

export function buildTemplateContext(
  context: TemplateRenderContext,
  props: Record<string, unknown>,
  images: Array<HTMLImageElement | undefined>,
): TemplateContext {
  return {
    page: context.page,
    props,
    images,
    logo: context.asset.logo,
    palette: getTemplatePalette(context.page),
    measure: domMeasureText,
  };
}

export function renderSceneNode(
  node: SceneNode,
  key: string | number,
): React.ReactNode {
  switch (node.type) {
    case "Rect": {
      const { type: _t, ...rest } = node;
      return <Rect key={key} {...rest} />;
    }
    case "Line": {
      const { type: _t, ...rest } = node;
      return <Line key={key} {...rest} />;
    }
    case "Text": {
      const { type: _t, fontWeight, wrap, ...rest } = node;
      return (
        <Text
          key={key}
          {...rest}
          fontStyle={fontWeight}
          wrap={wrap ?? "word"}
        />
      );
    }
    case "RichText": {
      return (
        <Group key={key} listening={false}>
          {node.spans.map((span, i) => (
            <Text
              key={i}
              x={span.x}
              y={span.y}
              text={span.text}
              fontSize={span.fontSize}
              fontFamily={span.fontFamily}
              fontStyle={span.fontWeight}
              fill={span.fill}
              wrap="none"
              ellipsis={false}
            />
          ))}
        </Group>
      );
    }
    case "Image": {
      const { type: _t, src, crop, ...rest } = node;
      if (!(src instanceof HTMLImageElement)) return null;
      return <KonvaImage key={key} {...rest} image={src} crop={crop} />;
    }
    case "Group": {
      const { type: _t, children, ...rest } = node;
      return (
        <Group key={key} listening={false} {...rest}>
          {children.map((n, i) => renderSceneNode(n, i))}
        </Group>
      );
    }
  }
}

export function TemplateSceneImage({
  node,
  attrs,
  context,
  images,
}: {
  node: BannerTemplateNode;
  attrs: Record<string, unknown>;
  context: TemplateRenderContext;
  images: Array<HTMLImageElement | undefined>;
}) {
  const rawSource = resolveTemplateImageSource(node, attrs, context);
  const source = typeof rawSource === "string" ? rawSource : undefined;
  const [loadedImage, setLoadedImage] = React.useState<HTMLImageElement>();
  React.useEffect(() => {
    if (context.templateImages) return;
    let cancelled = false;
    if (rawSource instanceof HTMLImageElement) {
      setLoadedImage(rawSource);
      return;
    }
    if (!source) {
      setLoadedImage(undefined);
      return;
    }
    if (source === context.page.image && images[0]) {
      setLoadedImage(images[0]);
      return;
    }
    if (source === "asset.logo") {
      setLoadedImage(context.asset.logo);
      return;
    }
    void loadImage(source)
      .then((image) => {
        if (!cancelled) setLoadedImage(image);
      })
      .catch(() => {
        if (!cancelled) setLoadedImage(undefined);
      });
    return () => {
      cancelled = true;
    };
  }, [
    rawSource,
    source,
    context.page.image,
    context.asset.logo,
    context.templateImages,
    images,
  ]);

  const image =
    rawSource instanceof HTMLImageElement
      ? rawSource
      : source === context.page.image
        ? images[0]
        : context.templateImages
          ? context.templateImages.get(source ?? "")
          : loadedImage;
  if (!image) return null;
  const { fit, ...imageAttrs } = attrs;
  let crop: (Konva.Vector2d & { width: number; height: number }) | undefined;
  if (fit === "cover") {
    const width = Number(attrs.width ?? 0);
    const height = Number(attrs.height ?? 0);
    const isPageImage = source === context.page.image;
    const scale =
      Math.max(width / image.width, height / image.height) *
      (isPageImage ? context.page.zoom : 1);
    const sourceWidth = width / scale;
    const sourceHeight = height / scale;
    const maxX = Math.max(0, image.width - sourceWidth);
    const maxY = Math.max(0, image.height - sourceHeight);
    crop = {
      x: isPageImage
        ? Math.max(0, maxX / 2 - ((context.page.offsetX / 100) * maxX) / 2)
        : maxX / 2,
      y: isPageImage
        ? Math.max(0, maxY / 2 - ((context.page.offsetY / 100) * maxY) / 2)
        : maxY / 2,
      width: sourceWidth,
      height: sourceHeight,
    };
  }
  if (fit === 'contain') Object.assign(imageAttrs, containImageBounds({ x: Number(attrs.x ?? 0), y: Number(attrs.y ?? 0), width: Number(attrs.width ?? 0), height: Number(attrs.height ?? 0) }, image));
  return <KonvaImage {...imageAttrs} image={image} crop={crop} />;
}

export function renderTemplateNode(
  node: BannerTemplateNode,
  context: TemplateRenderContext,
  images: Array<HTMLImageElement | undefined>,
): React.ReactNode {
  if (node.visibleWhen && !readTemplatePath(context, node.visibleWhen))
    return null;
  if (node.type === "Component") {
    const fn = node.component
      ? context.componentModules[node.component]
      : undefined;
    if (!fn) return null;
    const props = (resolveTemplateValue(node.props ?? {}, context) ??
      {}) as Record<string, unknown>;
    const ctx = buildTemplateContext(context, props, images);
    const sceneNodes = fn(ctx);
    return (
      <Group key={node.id} listening={false}>
        {sceneNodes.map((n, i) => renderSceneNode(n, `${node.id}-${i}`))}
      </Group>
    );
  }
  if (node.each) {
    const each = node.each;
    const values = readTemplatePath(context, each.bind);
    if (!Array.isArray(values)) return null;
    return values.slice(0, each.limit ?? values.length).map((item, index) => {
      const childContext = { ...context, item, itemAlias: each.as };
      const attrs = {
        ...(resolveTemplateValue(node.attrs ?? {}, context) as Record<
          string,
          unknown
        >),
        y: Number(node.attrs?.y ?? 0) + index * (each.stepY ?? 0),
      };
      return (
        <Group key={`${node.id}-${index}`} {...attrs}>
          {node.children?.map((child) =>
            renderTemplateNode(child, childContext, images),
          )}
        </Group>
      );
    });
  }

  const attrs = (resolveTemplateValue(node.attrs ?? {}, context) ??
    {}) as Record<string, unknown>;
  const rawText =
    node.text === undefined
      ? attrs.text
      : resolveTemplateValue(node.text, context);
  const text = rawText === undefined ? undefined : String(rawText ?? "");
  if (attrs.autoFontSize && text) {
    const options = attrs.autoFontSize as {
      short?: number;
      medium?: number;
      long?: number;
      mediumAfter?: number;
      longAfter?: number;
    };
    const plainText = text.replace(/\*/g, "");
    attrs.fontSize =
      plainText.length > (options.longAfter ?? 60)
        ? options.long
        : plainText.length > (options.mediumAfter ?? 36)
          ? options.medium
          : options.short;
    delete attrs.autoFontSize;
  }

  switch (node.type) {
    case "Rect":
      return <Rect key={node.id} {...attrs} />;
    case "Line":
      return <Line key={node.id} {...attrs} />;
    case "Text": {
      const source = typeof node.text === 'object' ? node.text.bind : undefined;
      const input = getBannerTemplate(context.page.templateId)?.inputs.find(input => input.source === source);
      if (input?.formats !== undefined) return renderSceneNode(formattedText({
        text: text ?? '', formats: input.formats,
        x: Number(attrs.x ?? 0), y: Number(attrs.y ?? 0),
        width: Number(attrs.width ?? 1080), height: Number(attrs.height ?? 200),
        fontSize: Number(attrs.fontSize ?? 32), fontFamily: String(attrs.fontFamily ?? 'Figtree'),
        fontWeight: String(attrs.fontStyle ?? '400'), lineHeight: Number(attrs.lineHeight ?? 1.1),
        fill: String(attrs.fill ?? '#ffffff'), highlightFill: context.page.highlightColor,
        measure: domMeasureText, align: String(attrs.align ?? 'left'), verticalAlign: String(attrs.verticalAlign ?? 'top'),
      }), node.id);
      return text?.includes("*") ? (
        <TemplateRichText key={node.id} text={text} attrs={attrs} />
      ) : (
        <Text key={node.id} {...attrs} text={text ?? ""} />
      );
    }
    case "Image":
      return (
        <TemplateSceneImage
          key={node.id}
          node={node}
          attrs={attrs}
          context={context}
          images={images}
        />
      );
    case "Group":
      return (
        <Group key={node.id} {...attrs}>
          {node.children?.map((child) =>
            renderTemplateNode(child, context, images),
          )}
        </Group>
      );
    default:
      return null;
  }
}

export function TemplateSceneArtwork({
  page,
  images,
  logo,
  templateImages,
}: BannerArtworkProps) {
  const template = getBannerTemplate(page.templateId);
  if (!template) return null;
  if (!template.layout) return null;
  const context = createTemplateRenderContext({
    page,
    images,
    logo,
    templateImages,
  })!;
  return (
    <>
      {template.layout.layers.map((layer) => (
        <Group
          key={layer.id}
          visible={!page.hiddenLayers?.includes(layer.id)}
          listening={false}
        >
          {layer.nodes.map((node) => renderTemplateNode(node, context, images))}
        </Group>
      ))}
    </>
  );
}

export const BannerArtwork = TemplateSceneArtwork;
