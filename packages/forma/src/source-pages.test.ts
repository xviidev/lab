import { describe, expect, it } from "vitest";
import { createPagesFromSources, sourceShortCode } from "./source-pages";
import type { StudioProductInput, StudioShortCode } from "./studio-types";

const product: StudioProductInput = {
  id: "evetry:p1",
  name: "Tas Linen",
  image: "data:image/png;base64,AA==",
  brandName: "Evetry",
  categoryName: "Tas",
  minPrice: 125000,
  maxPrice: 125000,
};
const codes: StudioShortCode[] = [
  { code: 999, year: 2025, targetType: "product", target: product.id },
  { code: 0, year: 2026, targetType: "product", target: product.id },
  { code: 42, year: 2026, targetType: "collection", target: "evetry:c1" },
];
describe("Forma pages from catalog data", () => {
  it("composes collection cover and deduplicated product pages with their own latest codes", () => {
    let n = 0;
    const collection = {
      id: "evetry:c1",
      title: "Linen",
      featuredImage: product.image,
      products: [product],
    };
    const input = [
      { type: "collection" as const, item: collection },
      { type: "product" as const, item: product },
    ];
    const before = JSON.stringify(input);
    const pages = createPagesFromSources(input, codes, undefined, () =>
      String(++n),
    );
    expect(pages.map((p) => [p.type, p.title, p.code])).toEqual([
      ["cover", "Linen", "42"],
      ["product", "Tas Linen", "0"],
    ]);
    expect(pages[0].featuredProducts).toEqual([product]);
    expect(pages[1].product).toEqual(product);
    expect(pages[1].categoryLabel).toBe("Tas");
    expect(pages[1].image).toBe(product.image);
    expect(pages[1].totalProductPages).toBe(1);
    expect(JSON.stringify(input)).toBe(before);
  });
  it("keeps the selected compatible template and never invents missing codes", () => {
    const first = createPagesFromSources(
      [{ type: "product", item: product }],
      [],
    )[0];
    const next = createPagesFromSources(
      [{ type: "product", item: product }],
      [],
      first.templateId,
    )[0];
    expect(next.templateId).toBe(first.templateId);
    expect(next.code).toBe("");
    expect(sourceShortCode(codes, "product", "p1")).toBe("");
  });
  it("rejects collections exceeding the document page limit", () => {
    expect(() =>
      createPagesFromSources(
        [
          {
            type: "collection",
            item: {
              id: "c",
              title: "Besar",
              products: Array.from({ length: 100 }, (_, i) => ({
                ...product,
                id: String(i),
              })),
            },
          },
        ],
        [],
      ),
    ).toThrow("100 halaman");
  });
});
