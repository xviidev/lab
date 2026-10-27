import { describe, expect, it } from "vitest";
import {
  createPlannedPages,
  planFromSources,
  emptyDocumentPlan,
  documentPlanSchema,
  syncPlanWithLibrary,
  librarySources,
} from "./document-plan";
import { resolveFormaData, type FormaData } from "./data";
import { createPagesFromSources } from "./source-pages";
import { BANNER_TEMPLATES } from "./templates/banner-templates";
const data: FormaData = {
  version: 1,
  products: ["a", "b"].map((id) => ({
    id,
    name: `Produk ${id}`,
    image: "data:image/png;base64,AA==",
    price: { min: 100, max: 100 },
    shortcode: { value: id === "a" ? "001" : "0" },
  })),
  collections: [
    {
      id: "c",
      title: "Koleksi",
      image: "data:image/png;base64,AA==",
      productIds: ["a", "b"],
      shortcode: { value: "12" },
    },
  ],
};
describe("Forma document planning", () => {
  it("uses the whole library automatically with deduplicated collection members", () => {
    const plan = syncPlanWithLibrary(data, emptyDocumentPlan());
    expect(plan.sources).toEqual(librarySources(data));
    expect(plan.entries).toEqual([
      { type: "cover", id: "c" },
      { type: "product", id: "a" },
      { type: "product", id: "b" },
    ]);
    expect(syncPlanWithLibrary(data, plan)).toBe(plan);
  });
  it("keeps exclusions/order and appends new library items without generating document pages", () => {
    const full = syncPlanWithLibrary(data, emptyDocumentPlan());
    const edited = {
      ...full,
      entries: [
        { type: "product" as const, id: "b" },
        { type: "cover" as const, id: "c" },
      ],
    };
    const nextData = {
      ...data,
      products: [...data.products, { ...data.products[0], id: "new" }],
      collections: [{ ...data.collections[0], productIds: ["a", "b", "new"] }],
    };
    const synced = syncPlanWithLibrary(nextData, edited);
    expect(synced.entries).toEqual([
      ...edited.entries,
      { type: "product", id: "new" },
    ]);
    expect(synced.sources).toEqual(librarySources(nextData));
    expect(edited.entries).toHaveLength(2);
  });
  it("migrates old collection-only drafts without bringing back deliberately excluded member pages", () => {
    const old = planFromSources(data, [{ type: "collection", id: "c" }]);
    old.entries = old.entries.filter((entry) => entry.id !== "b");
    expect(syncPlanWithLibrary(data, old).entries).toEqual(old.entries);
    const removed = { ...data, products: [], collections: [] };
    expect(syncPlanWithLibrary(removed, old).entries).toEqual([]);
  });
  it("deduplicates selected collection members and independent products in source order", () => {
    const plan = planFromSources(data, [
      { type: "collection", id: "c" },
      { type: "product", id: "a" },
    ]);
    expect(plan.entries).toEqual([
      { type: "cover", id: "c" },
      { type: "product", id: "a" },
      { type: "product", id: "b" },
    ]);
    const before = JSON.stringify(data);
    const pages = createPlannedPages(data, plan);
    expect(pages.map((page) => page.code)).toEqual(["12", "001", "0"]);
    expect(JSON.stringify(data)).toBe(before);
  });
  it("respects manual order and removed covers/products without changing registry shapes or fonts", () => {
    const plan = planFromSources(data, [{ type: "collection", id: "c" }]);
    plan.entries = [
      { type: "product", id: "b" },
      { type: "cover", id: "c" },
    ];
    const registry = JSON.stringify(BANNER_TEMPLATES);
    const pages = createPlannedPages(data, plan, () => "page");
    expect(pages.map((page) => page.title)).toEqual(["Produk b", "Koleksi"]);
    expect(pages[1].featuredProducts?.map((product) => product.id)).toEqual([
      "b",
    ]);
    const resolved = resolveFormaData(data);
    const original = createPagesFromSources(
      [{ type: "product", item: resolved.products[1] }],
      resolved.shortCodes,
      plan.productTemplateId,
      () => "page",
    )[0];
    expect(pages[0]).toEqual({ ...original, totalPages: 2 });
    expect(JSON.stringify(BANNER_TEMPLATES)).toBe(registry);
  });
  it("permits product-only plans and compatible template choices", () => {
    const plan = planFromSources(data, [{ type: "product", id: "a" }]);
    for (const template of BANNER_TEMPLATES.filter(
      (t) => t.role === "product",
    )) {
      const [page] = createPlannedPages(data, {
        ...plan,
        productTemplateId: template.id,
      });
      expect(page.templateId).toBe(template.id);
      expect(page.designLayers).toEqual([]);
    }
    expect(documentPlanSchema.parse(JSON.parse(JSON.stringify(plan)))).toEqual(
      plan,
    );
  });
  it("rejects stale references, wrong templates, empty and oversized plans before creating pages", () => {
    const plan = planFromSources(data, [{ type: "product", id: "a" }]);
    expect(() => createPlannedPages(data, emptyDocumentPlan())).toThrow(
      "setidaknya",
    );
    expect(() =>
      planFromSources(data, [{ type: "collection", id: "missing" }]),
    ).toThrow("Koleksi");
    expect(() =>
      createPlannedPages(data, {
        ...plan,
        productTemplateId: plan.coverTemplateId,
      }),
    ).toThrow("Template");
    expect(() =>
      createPlannedPages(data, {
        ...plan,
        entries: [{ type: "product", id: "missing" }],
      }),
    ).toThrow("Produk");
    expect(() =>
      createPlannedPages(data, {
        ...plan,
        entries: [plan.entries[0], plan.entries[0]],
      }),
    ).toThrow("ganda");
    expect(() =>
      createPlannedPages(data, {
        ...plan,
        entries: Array(101).fill(plan.entries[0]),
      }),
    ).toThrow("100 halaman");
  });
});
