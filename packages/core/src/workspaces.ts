import {
  PRODUCT_TYPE_IDS,
  productPhotoViewSchema,
} from "./product-presentation";
/** Browser-only feature documents. Each Lab project owns its library and tool drafts. */
import { z } from "zod";
import { documentPlanSchema } from "@evetry/forma/document-plan";
import { storyboardSchema } from "./storyboard";
import {
  catalogMarketplaceSchema,
  catalogShortCodeSchema,
  catalogCategoryIconSchema,
} from "./evetry-catalog";
import { db, touchProject, pendingProject } from "./projects";
import type { SavedStudio, LocalBannerAsset } from "@evetry/forma/studio-types";
import type { CuratedProduct, CuratedCollection } from "./types/index";

const localImage = z
  .string()
  .refine(
    (value) =>
      !value ||
      /^data:image\/(?:png|jpeg|webp|svg\+xml)[;,]/.test(value) ||
      /^\/models\/[\w.-]+$/.test(value),
    "Gunakan gambar lokal yang valid.",
  );
export const localProductSchema = z.object({
  sparkCategory: z.enum(PRODUCT_TYPE_IDS).exclude(["auto"]).optional(),
  id: z.string(),
  name: z.string().min(1).max(300),
  brandName: z.string(),
  image: localImage,
  description: z.string().max(12000).optional(),
  notes: z.string().max(4000).optional(),
  attributeJson: z
    .string()
    .max(50000)
    .refine((value) => {
      if (!value.trim()) return true;
      try {
        const parsed: unknown = JSON.parse(value);
        return (
          parsed !== null &&
          typeof parsed === "object" &&
          !Array.isArray(parsed)
        );
      } catch {
        return false;
      }
    }, "Atribut harus berupa objek JSON yang valid.")
    .optional(),
  photos: z
    .array(
      z.object({
        id: z.string(),
        label: z.string().max(300),
        view: productPhotoViewSchema.optional(),
        image: localImage.refine(
          (value) => Boolean(value),
          "Foto tidak boleh kosong.",
        ),
      }),
    )
    .max(12)
    .optional(),
  categoryName: z.string().nullable().optional(),
  categoryIcon: catalogCategoryIconSchema.nullable().optional(),
  categoryId: z.string().nullable().optional(),
  minPrice: z.number().nonnegative(),
  maxPrice: z.number().nonnegative(),
  slug: z.string(),
  rating: z.number().nullable(),
  reviewsCount: z.number(),
  brandVerified: z.boolean(),
  tags: z.array(z.string()),
  marketplaces: z.array(catalogMarketplaceSchema),
  categorySlug: z.string().nullable().optional(),
  badge: z.string().nullable().optional(),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]),
  createdAt: z.string(),
});
const pageSchema = z
  .object({
    id: z.string(),
    templateId: z.string(),
    type: z.enum(["cover", "product", "content"]),
    label: z.string(),
    title: z.string(),
    image: localImage,
    code: z.string(),
    pageNumber: z.number(),
    totalPages: z.number(),
    backgroundColor: z.string(),
    highlightColor: z.string(),
    zoom: z.number().finite().positive(),
    offsetX: z.number().finite(),
    offsetY: z.number().finite(),
  })
  .passthrough();
export const workspaceSchema = z.object({
  projectId: z.string().uuid(),
  products: z.array(localProductSchema).max(200).default([]),
  collections: z
    .array(
      z.object({
        id: z.string(),
        title: z.string(),
        featuredImage: localImage.nullable().optional(),
        products: z.array(localProductSchema),
      }),
    )
    .max(100)
    .default([]),
  studio: z
    .object({
      composition: documentPlanSchema.optional(),
      version: z.literal(1),
      selection: z
        .object({ type: z.enum(["product", "collection"]), id: z.string() })
        .nullable(),
      sources: z
        .array(
          z.object({ type: z.enum(["product", "collection"]), id: z.string() }),
        )
        .optional(),
      templateId: z.string(),
      activePageId: z.string(),
      pages: z.array(pageSchema).min(1).max(100),
    })
    .optional(),
  assets: z
    .array(z.object({ id: z.string(), name: z.string(), image: localImage }))
    .max(300)
    .default([]),
  drafts: z
    .record(z.string(), z.unknown())
    .default({})
    .superRefine((drafts, context) => {
      if (drafts["storyboard:draft.v1"] === undefined) return;
      const result = storyboardSchema.safeParse(drafts["storyboard:draft.v1"]);
      if (!result.success)
        context.addIssue({
          code: "custom",
          path: ["storyboard:draft.v1"],
          message: "Draft Storyboard tidak valid.",
        });
    }),
  shortCodes: z.array(catalogShortCodeSchema).max(10000).default([]),
});
export interface Workspace {
  projectId: string;
  products: CuratedProduct[];
  collections: Array<{
    id: string;
    title: string;
    featuredImage?: string | null;
    products: CuratedProduct[];
  }>;
  studio?: SavedStudio;
  assets: LocalBannerAsset[];
  drafts: Record<string, unknown>;
  shortCodes?: Array<import("./evetry-catalog").CatalogShortCode>;
}
export function emptyWorkspace(projectId: string): Workspace {
  return { projectId, products: [], collections: [], assets: [], drafts: {} };
}
export async function readWorkspace(projectId: string): Promise<Workspace> {
  return (await db.workspaces.get(projectId)) ?? emptyWorkspace(projectId);
}
export async function patchWorkspace(
  projectId: string,
  patch: Partial<Omit<Workspace, "projectId">>,
) {
  await db.transaction("rw", db.workspaces, db.projects, async () => {
    const current = await readWorkspace(projectId);
    if (
      Object.entries(patch).every(
        ([key, value]) =>
          JSON.stringify(current[key as keyof Workspace]) ===
          JSON.stringify(value),
      )
    )
      return;
    await db.workspaces.put({ ...current, ...patch, projectId });
    await touchProject(projectId);
  });
}
export async function saveToolDraft(
  projectId: string,
  key: string,
  value: unknown,
) {
  await db.transaction("rw", db.workspaces, db.projects, async () => {
    const current = await readWorkspace(projectId);
    if (JSON.stringify(current.drafts[key]) === JSON.stringify(value)) return;
    await db.workspaces.put({
      ...current,
      drafts: { ...current.drafts, [key]: value },
    });
    await touchProject(projectId);
  });
}

/** Update the library and collection references atomically; edited workflow documents stay independent. */
export async function saveLibraryProduct(
  projectId: string,
  input: CuratedProduct,
): Promise<Workspace> {
  const product = localProductSchema.parse(input);
  if (!product.image) throw new Error("Pilih foto utama produk.");
  const photos = product.photos ?? [];
  if (new Set(photos.map((photo) => photo.id)).size !== photos.length)
    throw new Error("ID foto harus unik.");
  if (new Set([product.image, ...photos.map((photo) => photo.image)]).size > 12)
    throw new Error("Maksimal 12 foto per produk.");
  return db.transaction("rw", db.workspaces, db.projects, async () => {
    const current = await readWorkspace(projectId);
    if (!(await db.projects.get(projectId)) && !pendingProject(projectId))
      throw new Error("Proyek tidak ditemukan.");
    const exists = current.products.some((item) => item.id === product.id);
    if (!exists && current.products.length >= 200)
      throw new Error("Pustaka maksimal 200 produk.");
    const next = {
      ...current,
      products: exists
        ? current.products.map((item) =>
            item.id === product.id ? product : item,
          )
        : [...current.products, product],
      collections: current.collections.map((collection) => ({
        ...collection,
        products: collection.products.map((item) =>
          item.id === product.id ? product : item,
        ),
      })),
    };
    await db.workspaces.put(next);
    await touchProject(projectId);
    return next;
  });
}

export function libraryProductPhotos(
  product: Pick<CuratedProduct, "image" | "photos">,
) {
  const photos = product.photos ?? [];
  const primary = photos.find((photo) => photo.image === product.image) ?? {
    id: "primary",
    label: "Foto utama",
    image: product.image,
  };
  return [
    ...new Map(
      [primary, ...photos]
        .filter((photo) => Boolean(photo.image))
        .map((photo) => [photo.image, photo]),
    ).values(),
  ];
}

export async function saveProductAttributeJson(
  projectId: string,
  productId: string,
  attributeJson: string,
) {
  return db.transaction("rw", db.workspaces, db.projects, async () => {
    const workspace = await readWorkspace(projectId);
    const product = workspace.products.find((item) => item.id === productId);
    if (!product) throw new Error("Produk tidak ditemukan di pustaka proyek.");
    return saveLibraryProduct(projectId, { ...product, attributeJson });
  });
}
