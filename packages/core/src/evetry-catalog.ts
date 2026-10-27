/** Public Evetry catalog client. Browser-only, credential-free, with validated response boundaries. */
import { z } from "zod";

const httpsUrl = z
  .url()
  .refine((value) => new URL(value).protocol === "https:", "URL harus HTTPS.");
export const catalogMarketplaceSchema = z.object({
  id: z.string().optional(),
  marketplaceId: z.string(),
  marketplaceName: z.string(),
  url: httpsUrl,
  shopName: z.string(),
  price: z.number().finite().nonnegative(),
  isOfficial: z.boolean(),
});
export const catalogShortCodeSchema = z.object({
  id: z.string().optional(),
  code: z.number().int().min(0).max(2147483647),
  year: z.number().int().min(2000).max(9999),
  targetType: z.enum(["product", "collection"]),
  target: z.string().min(1),
});
export type CatalogShortCode = z.infer<typeof catalogShortCodeSchema>;
/** Category artwork is embedded SVG, never an external icon lookup or URL. */
export const catalogCategoryIconSchema = z
  .string()
  .max(24000)
  .refine(
    (value) =>
      !value ||
      /^data:image\/svg\+xml(?:;base64|;utf8|;charset=utf-8)?,/.test(value),
    "Ikon kategori harus SVG lokal.",
  );
export const catalogProductSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(300),
  slug: z.string(),
  brandName: z.string(),
  brandVerified: z.boolean(),
  image: httpsUrl,
  categoryId: z.string().nullable().optional(),
  categoryName: z.string().nullable().optional(),
  categoryIcon: catalogCategoryIconSchema.nullable().optional(),
  categorySlug: z.string().nullable().optional(),
  badge: z.string().nullable().optional(),
  rating: z.number().finite().nullable(),
  reviewsCount: z.number().nonnegative(),
  tags: z.array(z.string()),
  minPrice: z.number().finite().nonnegative(),
  maxPrice: z.number().finite().nonnegative(),
  marketplaces: z.array(catalogMarketplaceSchema),
  shortCodes: z.array(catalogShortCodeSchema).max(50).optional(),
  status: z.literal("PUBLISHED"),
  createdAt: z.string(),
});
export const catalogCollectionSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  slug: z.string(),
  description: z.string().nullable(),
  featuredImage: httpsUrl.nullable(),
  productCount: z.number().int().nonnegative(),
  shortCodes: z.array(catalogShortCodeSchema).max(50).optional(),
});
export type CatalogProduct = z.infer<typeof catalogProductSchema>;
export type CatalogCollection = z.infer<typeof catalogCollectionSchema>;
const paginationSchema = z.object({
  limit: z.number().int().min(1).max(50),
  offset: z.number().int().min(0).max(10000),
  hasMore: z.boolean(),
  nextOffset: z.number().int().min(0).max(10000).nullable(),
});
export interface CatalogPage<T> {
  items: T[];
  pagination: z.infer<typeof paginationSchema>;
}
export interface CatalogQuery {
  search?: string;
  collectionId?: string;
  offset?: number;
  signal?: AbortSignal;
}

async function request<T>(
  kind: string,
  schema: z.ZodType<T>,
  query: CatalogQuery,
): Promise<CatalogPage<T>> {
  const url = new URL("https://evetry.com/api/lab/v1/" + kind);
  url.searchParams.set("limit", "24");
  url.searchParams.set("offset", String(query.offset ?? 0));
  if (query.search?.trim())
    url.searchParams.set("q", query.search.trim().slice(0, 100));
  if (query.collectionId)
    url.searchParams.set("collectionId", query.collectionId);
  const response = await fetch(url, {
    credentials: "omit",
    mode: "cors",
    signal: query.signal
      ? AbortSignal.any([query.signal, AbortSignal.timeout(20000)])
      : AbortSignal.timeout(20000),
  });
  if (!response.ok)
    throw new Error(
      response.status === 403
        ? "Akses Evetry belum diizinkan untuk alamat Lab ini."
        : "Katalog Evetry belum dapat dimuat.",
    );
  const parsed = z
    .object({ items: z.array(schema).max(24), pagination: paginationSchema })
    .safeParse(await response.json());
  if (!parsed.success) throw new Error("Format katalog Evetry tidak sesuai.");
  const page = parsed.data;
  for (const item of page.items) {
    const entry = item as { id: string; shortCodes?: CatalogShortCode[] };
    if (
      entry.shortCodes?.some(
        (code) =>
          code.target !== entry.id ||
          code.targetType !== (kind === "products" ? "product" : "collection"),
      )
    )
      throw new Error("Target shortcode tidak valid.");
  }
  if (
    page.pagination.offset !== (query.offset ?? 0) ||
    (page.pagination.hasMore &&
      (page.pagination.nextOffset === null ||
        page.pagination.nextOffset <= page.pagination.offset))
  )
    throw new Error("Paginasi katalog tidak valid.");
  return page;
}
export const searchEvetryProducts = (query: CatalogQuery = {}) =>
  request("products", catalogProductSchema, query);
export const searchEvetryCollections = (query: CatalogQuery = {}) =>
  request("collections", catalogCollectionSchema, query);

/** Fetch every page of a chosen collection, with a strict local project capacity guard. */
export async function loadCollectionProducts(
  id: string,
  signal?: AbortSignal,
): Promise<CatalogProduct[]> {
  const products = new Map<string, CatalogProduct>();
  let offset = 0;
  for (;;) {
    const page = await searchEvetryProducts({
      collectionId: id,
      offset,
      signal,
    });
    for (const item of page.items) products.set(item.id, item);
    if (products.size > 200)
      throw new Error("Koleksi melebihi batas 200 produk per proyek.");
    if (!page.pagination.hasMore) return [...products.values()];
    offset = page.pagination.nextOffset!;
  }
}
