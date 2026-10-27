import type { BannerPage } from "../studio-types";
import { getBannerTemplate } from "../templates/banner-templates";
import type { BannerTemplateNode } from "../templates/banner-templates";
import {
  createTemplateRenderContext,
  readTemplatePath,
  resolveTemplateImageSource,
  resolveTemplateValue,
} from "./TemplateRenderer";
import type { TemplateRenderContext } from "./TemplateRenderer";
import {
  colors,
  getLogo,
  loadDesignLayerImages,
  loadImage,
  loadPageImages,
  loadTemplateFonts,
} from "./image-loader";

/** Preview and export await the same fonts and resolved images before drawing. */
export async function loadArtworkAssets(page: BannerPage) {
  const template = getBannerTemplate(page.templateId);
  const [images, logo, designImages] = await Promise.all([
    loadPageImages(page),
    getLogo(colors(page.backgroundColor).foreground),
    loadDesignLayerImages(page),
    loadTemplateFonts(template).then(() => document.fonts.ready),
  ]);
  const context = createTemplateRenderContext({ page, images, logo });
  const templateImages = new Map<string, HTMLImageElement | undefined>();
  const sources = new Set<string>();
  function visit(node: BannerTemplateNode, ctx: TemplateRenderContext) {
    if (node.visibleWhen && !readTemplatePath(ctx, node.visibleWhen)) return;
    if (node.type === "Component") return;
    if (node.each) {
      const values = readTemplatePath(ctx, node.each.bind);
      if (!Array.isArray(values)) return;
      for (const item of values.slice(0, node.each.limit ?? values.length)) {
        for (const child of node.children ?? []) {
          visit(child, { ...ctx, item, itemAlias: node.each.as });
        }
      }
      return;
    }
    if (node.type === "Image") {
      const attrs = resolveTemplateValue(node.attrs ?? {}, ctx) as Record<
        string,
        unknown
      >;
      const source = resolveTemplateImageSource(node, attrs, ctx);
      if (typeof source === "string" && source && source !== page.image)
        sources.add(source);
    }
    for (const child of node.children ?? []) visit(child, ctx);
  }
  if (context) {
    for (const layer of template?.layout?.layers ?? []) {
      if (!page.hiddenLayers?.includes(layer.id)) {
        for (const node of layer.nodes) visit(node, context);
      }
    }
  }
  await Promise.all(
    [...sources].map(async (source) => {
      templateImages.set(
        source,
        await loadImage(source).catch(() => undefined),
      );
    }),
  );
  return { images, logo, designImages, templateImages };
}
