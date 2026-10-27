/** Document composition changes page order/content, never template geometry or typography. */
import { z } from "zod";
import { formaDataSchema, resolveFormaData, type FormaData } from "./data";
import { createPagesFromSources } from "./source-pages";
import { numberStudioPages } from "./studio-document";
import {
  getBannerTemplate,
  getDefaultBannerTemplateIdForLayout,
} from "./templates/banner-templates";
import type { BannerPage, StudioSource } from "./studio-types";

export const documentPlanSchema = z.object({
  version: z.literal(1),
  libraryMode: z.literal("all").optional(),
  sources: z
    .array(
      z.object({
        type: z.enum(["product", "collection"]),
        id: z.string().min(1),
      }),
    )
    .max(300),
  entries: z
    .array(
      z.object({ type: z.enum(["product", "cover"]), id: z.string().min(1) }),
    )
    .max(300),
  productTemplateId: z.string().min(1),
  coverTemplateId: z.string().min(1),
});
export type DocumentPlan = z.infer<typeof documentPlanSchema>;
export function emptyDocumentPlan(): DocumentPlan {
  return {
    version: 1,
    sources: [],
    entries: [],
    productTemplateId: getDefaultBannerTemplateIdForLayout("product"),
    coverTemplateId: getDefaultBannerTemplateIdForLayout("cover"),
  };
}
export function librarySources(data: FormaData): StudioSource[] {
  return [
    ...data.collections.map((item) => ({
      type: "collection" as const,
      id: item.id,
    })),
    ...data.products.map((item) => ({ type: "product" as const, id: item.id })),
  ];
}
/** Include new library items, retaining manual order and deliberate page exclusions. */
export function syncPlanWithLibrary(
  data: FormaData,
  previous: DocumentPlan,
): DocumentPlan {
  const full = planFromSources(data, librarySources(data), previous);
  const key = (entry: DocumentPlan["entries"][number]) =>
    entry.type + ":" + entry.id;
  const valid = new Set(full.entries.map(key));
  const known = new Set(
    previous.sources.map(
      (source) =>
        (source.type === "collection" ? "cover" : "product") + ":" + source.id,
    ),
  );
  if (previous.libraryMode !== "all") {
    for (const source of previous.sources.filter(
      (source) => source.type === "collection",
    )) {
      for (const id of data.collections.find((c) => c.id === source.id)
        ?.productIds ?? [])
        known.add("product:" + id);
    }
  }
  const retained = previous.entries.filter((entry) => valid.has(key(entry)));
  const existing = new Set(retained.map(key));
  const added = full.entries.filter(
    (entry) => !existing.has(key(entry)) && !known.has(key(entry)),
  );
  const next: DocumentPlan = {
    ...full,
    libraryMode: "all",
    entries: [...retained, ...added],
  };
  return JSON.stringify(next) === JSON.stringify(previous) ? previous : next;
}
export function planFromSources(
  input: FormaData,
  sources: StudioSource[],
  previous = emptyDocumentPlan(),
): DocumentPlan {
  const data = formaDataSchema.parse(input);
  const entries: DocumentPlan["entries"] = [];
  const seen = new Set<string>();
  const add = (type: "product" | "cover", id: string) => {
    const key = type + ":" + id;
    if (!seen.has(key)) {
      seen.add(key);
      entries.push({ type, id });
    }
  };
  for (const source of sources) {
    if (source.type === "product") {
      if (!data.products.some((p) => p.id === source.id))
        throw new Error("Produk tidak tersedia.");
      add("product", source.id);
    } else {
      const collection = data.collections.find((c) => c.id === source.id);
      if (!collection) throw new Error("Koleksi tidak tersedia.");
      add("cover", collection.id);
      collection.productIds.forEach((id) => add("product", id));
    }
  }
  return { ...previous, sources, entries };
}
export function createPlannedPages(
  input: FormaData,
  inputPlan: DocumentPlan,
  makeId = () => "page-" + crypto.randomUUID(),
): BannerPage[] {
  const plan = documentPlanSchema.parse(inputPlan);
  if (!plan.entries.length)
    throw new Error("Tambahkan setidaknya satu halaman.");
  if (plan.entries.length > 100)
    throw new Error("Maksimal 100 halaman per dokumen.");
  for (const role of ["product", "cover"] as const) {
    const id =
      role === "product" ? plan.productTemplateId : plan.coverTemplateId;
    if (getBannerTemplate(id)?.role !== role)
      throw new Error("Template tidak sesuai jenis halaman.");
  }
  const { products, collections, shortCodes } = resolveFormaData(input);
  const included = new Set(
    plan.entries.filter((e) => e.type === "product").map((e) => e.id),
  );
  const seen = new Set<string>();
  const pages = plan.entries.map((entry) => {
    const key = entry.type + ":" + entry.id;
    if (seen.has(key)) throw new Error("Halaman sumber ganda.");
    seen.add(key);
    if (entry.type === "product") {
      const item = products.find((p) => p.id === entry.id);
      if (!item) throw new Error("Produk tidak tersedia.");
      return createPagesFromSources(
        [{ type: "product", item }],
        shortCodes,
        plan.productTemplateId,
        makeId,
      )[0];
    }
    const collection = collections.find((c) => c.id === entry.id);
    if (!collection) throw new Error("Koleksi tidak tersedia.");
    const item = {
      ...collection,
      products: collection.products.filter((p) => included.has(p.id)),
    };
    return createPagesFromSources(
      [{ type: "collection", item }],
      shortCodes,
      plan.coverTemplateId,
      makeId,
    )[0];
  });
  return numberStudioPages(pages);
}
