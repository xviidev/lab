import { productDirectionType } from "./product-presentation";
/** Import catalog snapshots and local photos atomically into the active project's local library. */
import { getOptimizedImageUrl } from "@evetry/ui/lib/utils";
import { db, touchProject, pendingProject } from "./projects";
import { readWorkspace, localProductSchema } from "./workspaces";
import type { CatalogProduct, CatalogCollection } from "./evetry-catalog";
import { readModelPhoto } from "./images/model-photo";
import type { CuratedProduct } from "./types/index";

export class CatalogImageError extends Error {
  constructor() {
    super(
      "Foto belum dapat dimuat melalui wsrv.nl. Coba lagi atau pilih foto dari perangkat.",
    );
  }
}
export async function downloadCatalogPhoto(
  url: string,
  signal?: AbortSignal,
): Promise<string> {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") throw new Error("Invalid URL");
    const response = await fetch(getOptimizedImageUrl(url), {
      mode: "cors",
      credentials: "omit",
      signal: signal
        ? AbortSignal.any([signal, AbortSignal.timeout(20000)])
        : AbortSignal.timeout(20000),
    });
    if (
      !response.ok ||
      Number(response.headers.get("content-length")) > 10 * 1024 * 1024
    )
      throw new Error("Invalid image");
    const blob = await response.blob();
    return await readModelPhoto(
      new File([blob], "evetry-product", { type: blob.type }),
    );
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new CatalogImageError();
  }
}
export async function importCatalogItems(
  projectId: string,
  items: CatalogProduct[],
  collection?: CatalogCollection,
  options: {
    signal?: AbortSignal;
    imageLoader?: (url: string) => Promise<string>;
  } = {},
) {
  const loader =
    options.imageLoader ??
    ((url: string) => downloadCatalogPhoto(url, options.signal));
  const before = await readWorkspace(projectId);
  const unique = [...new Map(items.map((item) => [item.id, item])).values()];
  const idFor = (id: string) => "evetry:" + id;
  if (
    new Set([
      ...before.products.map((item) => item.id),
      ...unique.map((item) => idFor(item.id)),
    ]).size > 200
  )
    throw new Error("Pustaka maksimal 200 produk per proyek.");
  if (
    collection &&
    !before.collections.some((item) => item.id === idFor(collection.id)) &&
    before.collections.length >= 100
  )
    throw new Error("Pustaka maksimal 100 koleksi.");
  const prepared: CuratedProduct[] = [];
  for (const item of unique) {
    options.signal?.throwIfAborted();
    const existing = before.products.find(
      (product) => product.id === idFor(item.id),
    );
    prepared.push(
      existing
        ? localProductSchema.parse({
            ...existing,
            ...(item.categoryIcon !== undefined
              ? { categoryIcon: item.categoryIcon }
              : {}),
          })
        : localProductSchema.parse({
            ...item,
            id: idFor(item.id),
            image: await loader(item.image),
          }),
    );
  }
  const previousCollection =
    collection &&
    before.collections.find((item) => item.id === idFor(collection.id));
  const cover = collection
    ? (previousCollection?.featuredImage ??
      (collection.featuredImage
        ? await loader(collection.featuredImage)
        : (prepared[0]?.image ?? null)))
    : null;
  localProductSchema.shape.image.nullable().parse(cover);
  options.signal?.throwIfAborted();
  return db.transaction("rw", db.workspaces, db.projects, async () => {
    const owner =
      (await db.projects.get(projectId)) ?? pendingProject(projectId);
    if (!owner) throw new Error("Proyek tidak ditemukan.");
    const current = await readWorkspace(projectId);
    const products = new Map(current.products.map((item) => [item.id, item]));
    for (const item of prepared) {
      const currentProduct = products.get(item.id);
      if (!currentProduct)
        products.set(
          item.id,
          owner.app === "spark"
            ? { ...item, sparkCategory: productDirectionType(item) }
            : item,
        );
      else {
        const source = unique.find((source) => idFor(source.id) === item.id);
        if (source?.categoryIcon !== undefined)
          products.set(item.id, {
            ...currentProduct,
            categoryIcon: item.categoryIcon,
          });
      }
    }
    if (products.size > 200)
      throw new Error("Pustaka maksimal 200 produk per proyek.");
    const collections = current.collections.map((collection) => ({
      ...collection,
      products: collection.products.map(
        (product) => products.get(product.id) ?? product,
      ),
    }));
    if (collection) {
      const saved = {
        id: idFor(collection.id),
        title: collection.title,
        featuredImage: cover,
        products: prepared.map((item) => products.get(item.id)!),
      };
      const index = collections.findIndex((item) => item.id === saved.id);
      if (index < 0) collections.push(saved);
      else collections[index] = saved;
      if (collections.length > 100)
        throw new Error("Pustaka maksimal 100 koleksi.");
    }
    const codeTargets = [...unique, ...(collection ? [collection] : [])].filter(
      (item) => item.shortCodes !== undefined,
    );
    const updatedTargets = new Set(codeTargets.map((item) => idFor(item.id)));
    const shortCodes = [
      ...(current.shortCodes ?? []).filter(
        (code) => !updatedTargets.has(code.target),
      ),
      ...codeTargets.flatMap((item) =>
        (item.shortCodes ?? []).map((code) => ({
          ...code,
          target: idFor(code.target),
        })),
      ),
    ].sort((a, b) => b.year - a.year || b.code - a.code);
    const workspace = {
      ...current,
      products: [...products.values()],
      collections,
      shortCodes,
    };
    await db.workspaces.put(workspace);
    await touchProject(projectId);
    return {
      workspace,
      products: prepared.map((item) => products.get(item.id)!),
    };
  });
}
