import { getOptimizedImageUrl } from "@evetry/ui/lib/utils";
import { localIconDataUrl } from "@evetry/ui/lib/local-icons";
import type { BannerProduct, BannerPage } from "../studio-types";
import type { BannerTemplateDefinition } from "../templates/banner-templates";

const imageCache = new Map<string, Promise<HTMLImageElement>>();
const categoryIconCache = new Map<string, Promise<string | undefined>>();

export function loadImage(source: string): Promise<HTMLImageElement> {
  const cached = imageCache.get(source);
  if (cached) return cached;
  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Gambar tidak dapat dimuat."));
    image.src = source;
  });
  imageCache.set(source, promise);
  if (imageCache.size > 20) {
    const firstKey = imageCache.keys().next().value;
    if (firstKey) imageCache.delete(firstKey);
  }
  return promise;
}

export function loadCategoryIcon(
  product: BannerProduct,
): Promise<string | undefined> {
  if (product.categoryIcon) return Promise.resolve(product.categoryIcon);
  const sourceName = "sparkles";
  const [setName, iconName] = sourceName.includes(":")
    ? sourceName.split(":", 2)
    : ["lucide", sourceName];
  const color = "#57534e";
  const cacheKey = `${setName}:${iconName}:${color}`;
  const cached = categoryIconCache.get(cacheKey);
  if (cached) return cached;
  const promise = Promise.resolve(localIconDataUrl("sparkles", color));
  categoryIconCache.set(cacheKey, promise);
  return promise;
}

export async function loadTemplateFonts(
  template: BannerTemplateDefinition | undefined,
): Promise<void> {
  await Promise.all(
    [
      { family: "Space Grotesk", weights: [400, 500, 600, 700] },
      ...(template?.fonts ?? []),
    ].flatMap((font) =>
      font.weights.map(async (weight) => {
        const faces = await document.fonts.load(
          `${weight} 48px "${font.family}"`,
        );
        if (!faces.length)
          throw new Error("Font template tidak tersedia: " + font.family);
      }),
    ),
  );
}

export function colors(color: string) {
  const safe = /^#[\da-f]{6}$/i.test(color) ? color : "#ffffff";
  const hex = safe.slice(1);
  const rgb = [0, 2, 4].map((offset) =>
    parseInt(hex.slice(offset, offset + 2), 16),
  );
  const foreground =
    (rgb[0] * 299 + rgb[1] * 587 + rgb[2] * 114) / 1000 > 150
      ? "#171717"
      : "#ffffff";
  return {
    safe,
    foreground,
  };
}

export function getLogo(fill = "#171717"): Promise<HTMLImageElement> {
  const cacheKey = `evetry-banner-logo-${fill}`;
  const cached = imageCache.get(cacheKey);
  if (cached) return cached;
  const sourceLogo = document.getElementById("banner-export-logo");
  if (!sourceLogo) {
    return Promise.reject(new Error("Logo Evetry tidak ditemukan."));
  }
  const svg = sourceLogo.cloneNode(true) as SVGSVGElement;
  svg.removeAttribute("id");
  svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  svg.setAttribute("width", "220");
  svg.setAttribute("height", "48");
  svg
    .querySelectorAll("path")
    .forEach((path) => path.setAttribute("fill", fill));
  const promise = loadImage(
    `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`,
  );
  imageCache.set(cacheKey, promise);
  return promise;
}

export function getCoverProducts(page: BannerPage): BannerProduct[] {
  return page.featuredProducts ?? (page.product ? [page.product] : []);
}

export function getVisibleCoverProducts(page: BannerPage): BannerProduct[] {
  const products = getCoverProducts(page);
  return products.slice(0, products.length > 5 ? 4 : 5);
}

export function formatCompactPriceRange(
  minPrice: number,
  maxPrice: number,
): string {
  if (minPrice <= 0 && maxPrice <= 0) return "";
  const format = (price: number) =>
    price >= 1000
      ? `${new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 }).format(price / 1000)}k`
      : new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(
          price,
        );
  const min = format(minPrice || maxPrice);
  const max = format(maxPrice || minPrice);
  return `Rp ${min}${minPrice !== maxPrice && minPrice > 0 && maxPrice > 0 ? `–${max}` : ""}`;
}

export async function loadPageImages(
  page: BannerPage,
): Promise<Array<HTMLImageElement | undefined>> {
  const categoryProducts =
    page.type === "cover"
      ? getVisibleCoverProducts(page)
      : page.product
        ? [page.product]
        : [];
  const getIconSvg = (val: unknown): string | undefined =>
    val &&
    typeof val === "object" &&
    "svgData" in val &&
    typeof val.svgData === "string"
      ? (val as { svgData: string }).svgData
      : undefined;

  const templateIconData = getIconSvg(page.templateValues?.categoryIcon);
  const categoryIcons = await Promise.all(
    categoryProducts.map(
      (item, index) =>
        (page.type === "cover" &&
          ((
            page.templateValues?.coverIcons as
              Record<string, { svgData?: string }> | undefined
          )?.[item.id]?.svgData ??
            page.coverIcons?.[item.id]?.svgData)) ||
        (page.type === "product" && index === 0
          ? templateIconData
          : undefined) ||
        loadCategoryIcon(item),
    ),
  );
  const nextIconData = getIconSvg(page.templateValues?.nextIcon);
  const decorativeIconData = getIconSvg(page.templateValues?.decorativeIcon);
  const sources = [
    page.image,
    ...categoryIcons.map((source: string | undefined) => source || ""),
    nextIconData || "",
    decorativeIconData || "",
  ];
  return Promise.all(
    sources.map((source, index) => {
      if (!source) return Promise.resolve(undefined);
      const dimensions = {
        width: index > 0 ? 96 : page.type === "cover" ? 696 : 664,
        height: index > 0 ? 96 : page.type === "cover" ? 870 : 830,
      };
      const imageSource = source.startsWith("data:image/")
        ? source
        : getOptimizedImageUrl(source, { ...dimensions, quality: 92 });
      return loadImage(imageSource).catch(() => undefined);
    }),
  );
}

export async function loadDesignLayerImages(
  page: BannerPage,
): Promise<Map<string, HTMLImageElement | undefined>> {
  const sources = (page.designLayers ?? []).flatMap((layer) =>
    layer.objects
      .filter((object) => object.type === "image" && object.image)
      .map((object) => ({
        id: object.id,
        source: object.image as string,
        width: object.width,
        height: object.height,
      })),
  );
  const entries = await Promise.all(
    sources.map(async ({ id, source, width, height }) => {
      const imageSource = source.startsWith("data:image/")
        ? source
        : getOptimizedImageUrl(source, { width, height, quality: 90 });
      return [id, await loadImage(imageSource).catch(() => undefined)] as const;
    }),
  );
  return new Map(entries);
}
