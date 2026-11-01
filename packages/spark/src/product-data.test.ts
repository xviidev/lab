import type { CuratedProduct } from "@evetry/core/types";
import { expect, test } from "vitest";
import {
  productEditorValues,
  productToolContext,
  resolveOutfitProducts,
  resolveWorkflowContext,
  selectLibraryProduct,
} from "./product-data";

const product: CuratedProduct = {
  id: "p",
  name: "Kemeja",
  brandName: "Lokal",
  image: "data:image/png;base64,AA==",
  description: "Katun tenun",
  notes: "Jahitan kontras",
  attributeJson: '{"material":"cotton"}',
  photos: [
    { id: "back", label: "Belakang", image: "data:image/png;base64,AQ==" },
  ],
  minPrice: 100,
  maxPrice: 100,
  slug: "",
  rating: null,
  reviewsCount: 0,
  brandVerified: false,
  tags: [],
  marketplaces: [],
  status: "PUBLISHED",
  createdAt: "2026-10-26",
};

test("explicit selection carries product enrichment and local photos into an independent snapshot", () => {
  const selected = selectLibraryProduct(product);
  expect(selected.description).toBe("Katun tenun\n\nJahitan kontras");
  expect(selected.attributeJson).toBe(product.attributeJson);
  expect(selected.photos).toHaveLength(2);
  expect(selected.photos?.[0].src).toBe(product.image);
  expect(selected.photos?.[1].label).toBe("Belakang");
  expect(selected).not.toHaveProperty("marketplaces");
});

test("saved product photo views propagate to picker snapshots, tool contexts and active outfit sources", () => {
  const source: CuratedProduct = {
    ...product,
    photos: [{ ...product.photos![0], view: "back" }],
  };
  expect(selectLibraryProduct(source).photos?.[1].view).toBe("back");
  expect(productToolContext(source).references[1].view).toBe("back");
  const slots = [
    {
      slotId: "top" as const,
      slotLabel: "Atasan",
      product: selectLibraryProduct(product),
    },
  ];
  expect(
    resolveOutfitProducts(slots, [source])[0].product?.photos?.[1].view,
  ).toBe("back");
});

test("product editor, picker snapshots and tool contexts use one saved Spark category", () => {
  const classified = {
    ...product,
    name: "A001",
    sparkCategory: "powerbank" as const,
    categoryName: "Kategori Evetry",
    categorySlug: "provider-group",
    categoryId: "source-id",
  };
  const draft = productEditorValues(classified);
  expect(draft.sparkCategory).toBe("powerbank");
  expect(draft.categoryName).toBe("Kategori Evetry");
  expect(draft.categoryId).toBe("source-id");
  const selected = selectLibraryProduct(classified);
  expect(selected.sparkCategory).toBe("powerbank");
  expect(selected.categoryName).toBe("Powerbank");
  const context = resolveWorkflowContext(
    [{ ...classified, sparkCategory: "charger" }],
    classified.id,
  );
  expect(context?.sparkCategory).toBe("charger");
  expect(context?.description).toContain("Kategori: Charger");
  expect(classified.categoryName).toBe("Kategori Evetry");
  expect(productEditorValues(product).sparkCategory).toBe("top");
});

test("clearing an optional legacy field restores the unchanged editor value", () => {
  const legacy = {
    ...product,
    description: undefined,
    notes: undefined,
    attributeJson: undefined,
    categoryName: null,
  };
  const baseline = productEditorValues(legacy);
  expect({ ...baseline, notes: "" }).toEqual(baseline);
  expect(productEditorValues({ ...legacy, notes: "" })).toEqual(baseline);
  expect(legacy.notes).toBeUndefined();
});

test("workflows resolve current product data and never carry another product's JSON", () => {
  const other = {
    ...product,
    id: "other",
    name: "Tas",
    description: "Kulit",
    notes: "",
    attributeJson: "",
    photos: [],
  };
  const context = resolveWorkflowContext([other], "other");
  expect(context?.productName).toBe("Tas");
  expect(context?.attributeJson).toBe("");
  expect(context?.description).toBe("Kulit");
  expect(
    resolveWorkflowContext([{ ...other, status: "ARCHIVED" }], "other"),
  ).toBeNull();
  expect(resolveWorkflowContext([], "deleted")).toBeNull();
});

test("video utilities resolve the same product while retaining their chosen photo subset", () => {
  const supplied = productToolContext(product);
  supplied.references = supplied.references.slice(1);
  const updated = {
    ...product,
    description: "Detail diperbarui",
    attributeJson: '{"updated":true}',
  };
  const context = resolveWorkflowContext([updated], "unrelated", supplied);
  expect(context?.productId).toBe(product.id);
  expect(context?.description).toContain("Detail diperbarui");
  expect(context?.attributeJson).toBe(updated.attributeJson);
  expect(context?.references).toHaveLength(1);
  expect(context?.references[0].id).toBe("back");
  expect(resolveWorkflowContext([], "unrelated", supplied)).toBeNull();
});

test("outfit slots refresh facts from products and retain only tool-specific styling", () => {
  const slots = [
    {
      slotId: "top" as const,
      slotLabel: "Atasan",
      product: selectLibraryProduct(product),
      visualDetails: "stale",
      garmentJson: '{"stale":true}',
      stylingNote: "Tuck in",
    },
  ];
  const refreshed = resolveOutfitProducts(slots, [
    { ...product, description: "Baru", attributeJson: "" },
  ]);
  expect(refreshed[0].visualDetails).toContain("Baru");
  expect(refreshed[0].garmentJson).toBe("");
  expect(refreshed[0].stylingNote).toBe("Tuck in");
  expect(resolveOutfitProducts(slots, [])[0].product).toBeNull();
  expect(resolveOutfitProducts(slots, [], true)[0].product?.id).toBe(
    product.id,
  );
});
