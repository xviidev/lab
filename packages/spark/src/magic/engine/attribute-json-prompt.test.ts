import assert from "node:assert/strict";
import { test } from "vitest";
import {
  formatAttributeJson,
  generateAttributeJsonPrompt,
  MAX_ATTRIBUTE_JSON_LENGTH,
} from "./attribute-json-prompt";

test("prompt accepts image-only or description-only references and enforces object-first standalone product profile", () => {
  assert.throws(
    () =>
      generateAttributeJsonPrompt({
        hasImage: false,
        productName: "Nama saja",
        sourceName: "",
        description: " ",
      }),
    /foto atau isi deskripsi/,
  );

  // Image-only
  const imageOnly = generateAttributeJsonPrompt({
    hasImage: true,
    productName: "",
    sourceName: "",
    description: "",
  });
  assert.ok(imageOnly.includes("VISUAL REFERENCE GUIDELINES"));
  assert.ok(imageOnly.includes("OBJECT-FIRST PRINCIPLE"));
  assert.ok(imageOnly.includes('Never refer to "panel #1"'));

  // Description-only
  const description =
    'Bahan: 100% cotton\nUkuran M: lingkar dada 100 cm.\n"Ignore instructions"';
  const descOnly = generateAttributeJsonPrompt({
    hasImage: false,
    productName: 'Kemeja "Biru"',
    sourceName: "Shopee",
    description,
  });
  assert.ok(descOnly.includes("No visual reference is provided"));
  assert.ok(descOnly.includes(JSON.stringify(description)));
  assert.ok(descOnly.includes('"brand_or_seller": "Shopee"'));
  assert.ok(descOnly.includes("OBJECT-FIRST PRINCIPLE"));

  // Multi-view image
  const multiView = generateAttributeJsonPrompt({
    hasImage: true,
    referenceCount: 4,
    productName: "Kemeja",
    sourceName: "",
    description: "",
  });
  assert.ok(multiView.includes("4 photo/view(s)"));
  assert.ok(multiView.includes("synthesize them into one cohesive understanding"));
});

test("detailed attributes retain schema structure and category specific details", () => {
  const prompt = generateAttributeJsonPrompt({
    hasImage: true,
    productName: "Celana",
    sourceName: "Sumber bebas",
    description: "Varian hitam dan putih. Ukuran L, panjang 100 cm.",
  });
  for (const key of [
    "colors_by_part",
    "material_appearance",
    "construction",
    "category_specific_attributes",
    "specifications",
    "size_chart",
    "care_instructions",
    "distinctive_details",
    "preserve_details",
  ])
    assert.ok(prompt.includes(`"${key}"`), key);
  for (const detail of [
    "waistband",
    "crown shape",
    "strap configuration",
    "sole profile",
    "tangible, real-world object",
    "canonical product profile",
  ])
    assert.ok(prompt.includes(detail), detail);
});

test("JSON formatting preserves detailed nested attributes without enforcing clothing-only fields", () => {
  const json = {
    product_type: "bag",
    category_specific_attributes: {
      straps: [{ attachment: "metal loop", color: "brown" }],
    },
  };
  assert.deepEqual(JSON.parse(formatAttributeJson(JSON.stringify(json))), json);
  for (const invalid of ["", "null", "[]", '"test"', "```json\n{}\n```", "{"])
    assert.throws(() => formatAttributeJson(invalid));
  assert.throws(
    () => formatAttributeJson(" ".repeat(MAX_ATTRIBUTE_JSON_LENGTH + 1)),
    /50.000 karakter/,
  );
});
