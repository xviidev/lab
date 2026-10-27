import { expect, it } from "vitest";
import { formaDataFromWorkspace } from "./forma";
import type { Workspace } from "../workspaces";
import { resolveFormaData } from "@evetry/forma/data";
import {
  createPlannedPages,
  planFromSources,
} from "@evetry/forma/document-plan";
const product: Workspace["products"][number] = {
  id: "evetry:p1",
  name: "Tas",
  brandName: "Merek",
  image: "data:image/png;base64,AA==",
  minPrice: 100,
  maxPrice: 100,
  slug: "tas",
  rating: null,
  reviewsCount: 0,
  brandVerified: true,
  tags: [],
  marketplaces: [],
  status: "PUBLISHED",
  createdAt: "2026-10-25",
  categoryName: "Tas",
  categoryIcon: "data:image/svg+xml;base64,PHN2Zy8+",
};
it("adapts saved Evetry data without leaking transport metadata and picks latest shortcode", () => {
  const result = formaDataFromWorkspace({
    products: [product],
    collections: [{ id: "evetry:c1", title: "Koleksi", products: [product] }],
    shortCodes: [
      { code: 999, year: 2025, targetType: "product", target: product.id },
      { code: 0, year: 2026, targetType: "product", target: product.id },
      { code: 12, year: 2026, targetType: "collection", target: "evetry:c1" },
    ],
  });
  expect(result.products[0]).toMatchObject({
    id: "evetry:p1",
    brand: "Merek",
    category: { name: "Tas", icon: product.categoryIcon },
    price: { min: 100, max: 100 },
    shortcode: { value: "0", year: 2026 },
  });
  expect(result.products[0]).not.toHaveProperty("status");
  expect(result.products[0]).not.toHaveProperty("marketplaces");
  expect(result.collections[0]).toMatchObject({
    productIds: [product.id],
    shortcode: { value: "12" },
  });
  expect(resolveFormaData(result).products[0].categoryIcon).toBe(
    product.categoryIcon,
  );
  const plan = planFromSources(result, [
    { type: "collection", id: "evetry:c1" },
  ]);
  expect(
    createPlannedPages(result, plan)[0].featuredProducts?.[0].categoryIcon,
  ).toBe(product.categoryIcon);
});
it("normalizes collection-only members into the shared product table without duplicates", () => {
  const result = formaDataFromWorkspace({
    products: [],
    collections: [
      { id: "local:c1", title: "Lokal", products: [product, product] },
    ],
  });
  expect(result.products).toHaveLength(1);
  expect(result.collections[0].productIds).toEqual([product.id]);
  expect(result.products[0].rating).toBeNull();
  expect(result.products[0].shortcode).toBeUndefined();
});
