import type { BannerDesignObject, BannerPage, PageDraft } from "./studio-types";

/** Keep product counters correct when covers are removed, inserted, or reordered. */
export function numberStudioPages(pages: readonly BannerPage[]): BannerPage[] {
  const totalProductPages = pages.filter(
    (page) => page.type === "product",
  ).length;
  let productPageNumber = 0;
  return pages.map((page, index) => ({
    ...page,
    pageNumber: index + 1,
    totalPages: pages.length,
    productPageNumber:
      page.type === "product" ? ++productPageNumber : undefined,
    totalProductPages,
  }));
}

export function formatProductPageCounter(page: BannerPage): string {
  const current = page.productPageNumber ?? Math.max(1, page.pageNumber - 1);
  const total = page.totalProductPages ?? Math.max(1, page.totalPages - 1);
  return `PRODUK ${String(current).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;
}

export function applyStudioPageDraft(
  page: BannerPage,
  draft: PageDraft,
  localImage?: string,
): BannerPage {
  const image = localImage ?? draft.image ?? page.image;
  const title = draft.title ?? page.title;
  const product = "product" in draft ? draft.product : page.product;
  return {
    ...page,
    ...draft,
    image,
    title,
    label:
      page.type === "cover" && page.label === "Sampul"
        ? "Sampul"
        : title || page.label,
    product,
  };
}

export function getDesignTextFontStyle(object: BannerDesignObject): string {
  return [
    object.fontStyle === "italic" ? "italic" : "",
    object.fontWeight ?? "600",
  ]
    .filter(Boolean)
    .join(" ");
}
