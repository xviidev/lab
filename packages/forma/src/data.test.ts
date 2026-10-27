import { describe, expect, it } from "vitest";
import {
  adaptFormaData,
  formaDataSchema,
  resolveFormaData,
  type FormaDataAdapter,
} from "./data";
import { createPagesFromSources } from "./source-pages";
const image = "data:image/png;base64,AA==";
const data = () => ({
  version: 1 as const,
  products: [
    {
      id: "sheet:sku-1",
      name: "Tas",
      image,
      price: { min: 100, max: 200 },
      shortcode: { value: "0012" },
    },
  ],
  collections: [
    {
      id: "sheet:look-1",
      title: "Harian",
      productIds: ["sheet:sku-1"],
      shortcode: { value: "0" },
    },
  ],
});
describe("Forma provider-neutral data", () => {
  it("composes the original templates from an unrelated provider adapter", () => {
    type Row = { sku: string; title: string; photo: string; price: number };
    const adapter: FormaDataAdapter<Row[]> = {
      id: "spreadsheet",
      adapt: (rows) => ({
        version: 1,
        products: rows.map((row) => ({
          id: `sheet:${row.sku}`,
          name: row.title,
          image: row.photo,
          price: { min: row.price, max: row.price },
        })),
        collections: [],
      }),
    };
    const normalized = adaptFormaData(adapter, [
      { sku: "1", title: "Tas", photo: image, price: 100 },
    ]);
    const resolved = resolveFormaData(normalized);
    const pages = createPagesFromSources(
      [{ type: "product", item: resolved.products[0] }],
      resolved.shortCodes,
    );
    expect(pages[0]).toMatchObject({
      title: "Tas",
      image,
      product: { id: "sheet:1", minPrice: 100, maxPrice: 100 },
    });
  });
  it("resolves memberships and preserves text shortcodes including leading zeroes", () => {
    const original = data();
    const before = JSON.stringify(original);
    const resolved = resolveFormaData(original);
    expect(resolved.collections[0].products[0]).toEqual(resolved.products[0]);
    const pages = createPagesFromSources(
      [{ type: "collection", item: resolved.collections[0] }],
      resolved.shortCodes,
    );
    expect(pages.map((page) => page.code)).toEqual(["0", "0012"]);
    expect(JSON.stringify(original)).toBe(before);
  });
  it("rejects broken references, duplicate IDs, invalid prices and remote snapshots", () => {
    const invalid = [
      {
        ...data(),
        products: [
          {
            ...data().products[0],
            category: { name: "Tas", icon: "https://icon.test/a.svg" },
          },
        ],
      },
      { ...data(), products: [...data().products, ...data().products] },
      {
        ...data(),
        collections: [...data().collections, ...data().collections],
      },
      {
        ...data(),
        collections: [{ ...data().collections[0], productIds: ["missing"] }],
      },
      {
        ...data(),
        collections: [
          {
            ...data().collections[0],
            productIds: ["sheet:sku-1", "sheet:sku-1"],
          },
        ],
      },
      {
        ...data(),
        products: [
          {
            ...data().products[0],
            image: "https://cdn.example.test/photo.jpg",
          },
        ],
      },
      {
        ...data(),
        products: [{ ...data().products[0], price: { min: 200, max: 100 } }],
      },
    ];
    for (const value of invalid)
      expect(formaDataSchema.safeParse(value).success).toBe(false);
    expect(formaDataSchema.safeParse({ ...data(), version: 2 }).success).toBe(
      false,
    );
  });
});
