import { expect, test } from "vitest";
import {
  createProductPresentation,
  productPresentationSchema,
  productDirectionType,
  presentationOptions,
  detailOptions,
  usageOptions,
  PRODUCT_TYPE_DEFINITIONS,
  PRODUCT_TYPE_IDS,
  DETAIL_IDS,
  normalizeProductPresentation,
  PRESENTATION_IDS,
  PRESENTATION_DEFINITIONS,
  productLayoutOptions,
  availableSparkCategories,
} from "./product-presentation";

test("specific product categories take precedence over their generic parents", () => {
  for (const [name, category] of [
    ["Case HP iPhone", "phone_case"],
    ["Power Bank USB-C", "powerbank"],
    ["Tumbler Kopi 500 ml", "tumbler"],
    ["Charger adaptor", "charger"],
    ["Kabel USB", "cable"],
    ["Jam tangan smartwatch", "wearable"],
    ["Kemeja navy", "top"],
    ["Celana jeans", "bottom"],
    ["Produk baru A001", "other"],
    ["Portable SSD", "electronics"],
    ["Headphone Case", "headphones"],
    ["Bookcase", "furniture"],
  ] as const) {
    expect(productDirectionType({ id: "p", name })).toBe(category);
  }
  expect(
    productDirectionType({ id: "p", name: "A001", categorySlug: "powerbank" }),
  ).toBe("powerbank");
  expect(productDirectionType({ id: "p", name: "A001" }, "tumbler")).toBe(
    "tumbler",
  );
});

test("saved Spark categories take precedence over provider metadata, names and old tool hints", () => {
  const product = {
    id: "p",
    name: "Kemeja",
    categoryName: "Fashion",
    categorySlug: "shirt",
    sparkCategory: "powerbank" as const,
  };
  expect(productDirectionType(product, "top")).toBe("powerbank");
  expect(
    availableSparkCategories([
      product,
      { ...product, id: "two", name: "Tumbler" },
    ]),
  ).toEqual([
    { id: "powerbank", name: "Powerbank", slug: "powerbank", sortOrder: 0 },
  ]);
  const value = normalizeProductPresentation(
    {
      ...createProductPresentation("p"),
      productType: "top",
      presentation: "hanger",
      sleeves: "rolled",
      visibleDetails: ["collar", "ports"],
    },
    product,
  );
  expect(value.productType).toBe("powerbank");
  expect(value.presentation).toBe("as_reference");
  expect(value.sleeves).toBe("as_reference");
  expect(value.visibleDetails).toEqual(["ports"]);
});

test("physical arrangements differ between product types, including within one family", () => {
  const choices = (type: Parameters<typeof presentationOptions>[0]) =>
    presentationOptions(type).map((option) => option.value);
  expect(choices("powerbank")).not.toContain("upright");
  expect(choices("powerbank")).not.toContain("open_layout");
  expect(choices("tumbler")).toContain("upright");
  expect(choices("tumbler")).toContain("open_layout");
  expect(choices("furniture")).not.toContain("held");
  expect(choices("furniture")).not.toContain("flat_lay");
  expect(choices("phone_case")).toContain("installed");
  expect(choices("phone_case")).not.toContain("mounted");
  expect(choices("phone")).toContain("mounted");
  expect(choices("phone")).not.toContain("open_layout");
  expect(
    presentationOptions("bottom").find((option) => option.value === "hanger")
      ?.label,
  ).toBe("Digantung");
});

test("changing arrangement removes incompatible usage and stale categories from prompts", () => {
  const top = { id: "p", name: "Kemeja" };
  const worn = {
    ...createProductPresentation("p"),
    presentation: "worn" as const,
    wearing: usageOptions("top")[1].value,
  };
  expect(normalizeProductPresentation(worn, top).wearing).toContain("Tuck");
  expect(
    normalizeProductPresentation({ ...worn, presentation: "hanger" }, top)
      .wearing,
  ).toBe("");
  expect(usageOptions("top", "flat_lay")).toEqual([]);
  expect(
    usageOptions("top", "held").map((option) => option.value),
  ).not.toContain(worn.wearing);
  expect(
    normalizeProductPresentation({ ...worn, presentation: "held" }, top)
      .presentation,
  ).toBe("as_reference");
  const bank = normalizeProductPresentation(
    {
      ...worn,
      presentation: "hanger",
      sleeves: "rolled",
      visibleDetails: ["collar", "ports"],
    },
    { id: "p", name: "Powerbank" },
  );
  expect(bank.presentation).toBe("as_reference");
  expect(bank.sleeves).toBe("as_reference");
  expect(bank.wearing).toBe("");
  expect(bank.visibleDetails).toEqual(["ports"]);
  const clean = normalizeProductPresentation(worn, top, "standalone");
  expect(clean.presentation).toBe("standalone");
  expect(clean.wearing).toBe("");
});

test("presentation and detail options suit the product instead of forcing fashion controls", () => {
  expect(
    presentationOptions("powerbank").map((item) => item.value),
  ).not.toContain("hanger");
  expect(presentationOptions("top").map((item) => item.value)).toContain(
    "hanger",
  );
  expect(presentationOptions("phone_case").map((item) => item.value)).toContain(
    "installed",
  );
  expect(
    presentationOptions("phone_case").map((item) => item.value),
  ).not.toContain("worn");
  expect(detailOptions("powerbank").map((item) => item.value)).toContain(
    "ports",
  );
  expect(detailOptions("powerbank").map((item) => item.value)).not.toContain(
    "collar",
  );
  expect(detailOptions("tumbler").map((item) => item.value)).toContain("lid");
  expect(detailOptions("phone_case").map((item) => item.value)).toContain(
    "camera_cutout",
  );
  expect(usageOptions("powerbank")[0].value).toMatch(/do not invent wattage/i);
});

test("shared registry entries are complete, unique and use valid detail IDs", () => {
  expect(new Set(PRODUCT_TYPE_DEFINITIONS.map((item) => item.id)).size).toBe(
    PRODUCT_TYPE_IDS.length,
  );
  for (const definition of PRODUCT_TYPE_DEFINITIONS) {
    for (const detail of definition.details)
      expect(DETAIL_IDS).toContain(detail);
    if (definition.id !== "auto") {
      expect(presentationOptions(definition.id).length).toBeGreaterThan(0);
      expect(usageOptions(definition.id).length).toBeGreaterThan(0);
    }
  }
});

test("older styling defaults still parse and new product state survives portable serialization", () => {
  expect(
    productPresentationSchema.parse({
      productId: "p",
      productType: "top",
      presentation: "worn",
    }).quantity,
  ).toBe(1);
  const value = {
    ...createProductPresentation("p"),
    productType: "powerbank" as const,
    deviceState: "charging" as const,
    connection: "connected" as const,
    visibleDetails: ["ports" as const, "indicator" as const],
    quantity: 2,
  };
  expect(
    productPresentationSchema.parse(JSON.parse(JSON.stringify(value))),
  ).toEqual(value);
  expect(
    productPresentationSchema.safeParse({ ...value, quantity: 7 }).success,
  ).toBe(false);
  expect(
    productPresentationSchema.safeParse({ ...value, productType: "unknown" })
      .success,
  ).toBe(false);
});

test("specific subtypes prevent laptop, speaker, book and utensil controls leaking across products", () => {
  for (const [name, type] of [
    ["Laptop 14 inch", "laptop"],
    ["Monitor 24 inch", "monitor"],
    ["Keyboard mechanical", "keyboard"],
    ["Mouse wireless", "mouse"],
    ["Speaker bluetooth", "speaker"],
    ["TWS earbuds", "earbuds"],
    ["Lensa kamera 50mm", "lens"],
    ["Notebook jurnal", "book"],
    ["Pulpen gel", "pen"],
    ["Piring keramik", "plate"],
    ["Garpu stainless", "cutlery"],
    ["Kotak makan", "storage_container"],
  ] as const) {
    expect(productDirectionType({ id: "p", name })).toBe(type);
  }
  expect(
    presentationOptions("laptop").some(
      (option) => option.value === "screen_open",
    ),
  ).toBe(true);
  expect(
    presentationOptions("keyboard").some(
      (option) => option.value === "screen_open",
    ),
  ).toBe(false);
  expect(
    presentationOptions("book").some((option) => option.value === "book_open"),
  ).toBe(true);
  expect(
    presentationOptions("pen").some((option) => option.value === "book_open"),
  ).toBe(false);
  expect(
    presentationOptions("speaker").some((option) => option.value === "worn"),
  ).toBe(false);
  expect(
    presentationOptions("headphones").some((option) => option.value === "worn"),
  ).toBe(true);
});

test("all physical presentation IDs have one definition and category-filtered reusable layouts", () => {
  expect(
    new Set(PRESENTATION_DEFINITIONS.map((option) => option.value)).size,
  ).toBe(PRESENTATION_IDS.length);
  for (const id of PRESENTATION_IDS)
    expect(PRESENTATION_DEFINITIONS.some((option) => option.value === id)).toBe(
      true,
    );
  expect(
    presentationOptions("top", "standalone").some(
      (option) => option.value === "folded",
    ),
  ).toBe(true);
  expect(
    presentationOptions("cable", "standalone").some(
      (option) => option.value === "folded",
    ),
  ).toBe(false);
  expect(
    productLayoutOptions("tumbler").some((option) => option.value === "nested"),
  ).toBe(true);
  expect(
    productLayoutOptions("laptop").some((option) => option.value === "nested"),
  ).toBe(false);
});

test("new controls survive serialization and reset on quantity, presentation and type changes", () => {
  const value = productPresentationSchema.parse({
    productId: "p",
    productType: "tumbler",
    quantity: 3,
    layout: "row",
    spacing: "separated",
    straw: "beside",
    lidState: "detached",
    labelFacing: "camera",
    cableLayout: "loose_coil",
  });
  expect(
    productPresentationSchema.parse(JSON.parse(JSON.stringify(value))),
  ).toEqual(value);
  const normalized = normalizeProductPresentation(value, {
    id: "p",
    name: "Tumbler",
  });
  expect(normalized.straw).toBe("beside");
  expect(normalized.lidState).toBe("detached");
  expect(normalized.cableLayout).toBe("as_reference");
  expect(
    normalizeProductPresentation(
      { ...normalized, quantity: 1 },
      { id: "p", name: "Tumbler" },
    ).layout,
  ).toBe("as_reference");
  expect(
    normalizeProductPresentation(
      { ...normalized, productType: "laptop", presentation: "screen_open" },
      { id: "p", name: "Laptop" },
    ).straw,
  ).toBe("as_reference");
  expect(productPresentationSchema.parse({ productId: "old" }).layout).toBe(
    "as_reference",
  );
});
