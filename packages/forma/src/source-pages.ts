/** Pure data-to-page composition using the unmodified Evetry template registry. */
import type {
  BannerPage,
  BannerTemplateId,
  StudioLoadedSource,
  StudioShortCode,
} from "./studio-types";
import {
  getBannerTemplate,
  getBannerTemplateInputDefaults,
  getDefaultBannerTemplateIdForLayout,
} from "./templates/banner-templates";
import { numberStudioPages } from "./studio-document";

export function sourceShortCode(
  shortCodes: readonly StudioShortCode[],
  targetType: string,
  target: string,
): string {
  const match = shortCodes
    .filter((code) => code.targetType === targetType && code.target === target)
    .sort(
      (a, b) =>
        (b.year ?? 0) - (a.year ?? 0) || Number(b.code) - Number(a.code),
    )[0];
  return match ? String(match.code) : "";
}
export function createPagesFromSources(
  items: readonly StudioLoadedSource[],
  shortCodes: readonly StudioShortCode[],
  activeTemplateId?: BannerTemplateId,
  makeId = () => "page-" + crypto.randomUUID(),
): BannerPage[] {
  const pages: BannerPage[] = [];
  const seenProducts = new Set<string>(),
    seenCollections = new Set<string>();
  const create = (
    role: "product" | "cover",
    title: string,
    image: string,
    code: string,
  ): BannerPage => {
    const templateId =
      getBannerTemplate(activeTemplateId ?? "")?.role === role
        ? activeTemplateId!
        : getDefaultBannerTemplateIdForLayout(role);
    const defaults = getBannerTemplateInputDefaults(
      getBannerTemplate(templateId),
    );
    return {
      ...defaults.page,
      id: makeId(),
      templateId,
      type: role,
      label: title,
      title,
      image,
      code,
      pageNumber: 1,
      totalPages: 1,
      backgroundColor: String(defaults.page.backgroundColor ?? "#f3f3f1"),
      highlightColor: String(defaults.page.highlightColor ?? "#292929"),
      zoom: 1,
      offsetX: 0,
      offsetY: 0,
      designLayers: [],
      templateValues: defaults.templateValues,
    };
  };
  const addProduct = (
    product: Extract<StudioLoadedSource, { type: "product" }>["item"],
  ) => {
    if (seenProducts.has(product.id)) return;
    seenProducts.add(product.id);
    const page = create(
      "product",
      product.name,
      product.image,
      sourceShortCode(shortCodes, "product", product.id),
    );
    pages.push({
      ...page,
      product,
      categoryLabel: product.categoryName ?? "",
      featuredProducts: [],
    });
  };
  for (const source of items) {
    if (source.type === "product") {
      addProduct(source.item);
      continue;
    }
    if (seenCollections.has(source.item.id)) continue;
    seenCollections.add(source.item.id);
    const collection = source.item;
    const page = create(
      "cover",
      collection.title,
      collection.featuredImage ?? "",
      sourceShortCode(shortCodes, "collection", collection.id),
    );
    pages.push({
      ...page,
      collection,
      featuredProducts: collection.products,
      categoryLabel: "KOLEKSI",
    });
    for (const product of collection.products) addProduct(product);
  }
  if (pages.length > 100) throw new Error("Maksimal 100 halaman per dokumen.");
  return numberStudioPages(pages);
}
