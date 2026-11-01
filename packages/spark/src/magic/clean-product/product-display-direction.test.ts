import { expect, test } from "vitest";
import {
  createProductPresentation,
  PRODUCT_TYPE_IDS,
  presentationOptions,
  productPresentationSchema,
  normalizeProductPresentation,
} from "@evetry/core/product-presentation";
import { PRODUCT_PHOTO_DIRECTIONS } from "./product-display-direction";
import { generateProductPhotoPrompt } from "./product-photo-prompt";
import type { CleanProductInput } from "../engine/clean-product-prompt";

const input: CleanProductInput = {
  hasImage: true,
  target: "Source product",
  productType: "auto",
  presentation: "auto",
  background: "white",
  aspectRatio: "4:5",
  attributeJson: "",
};
const photo = (name: string, presentation = createProductPresentation("p")) =>
  generateProductPhotoPrompt(input, { id: "p", name }, presentation);

test("every product category has its own physical styling direction and emits only its selected category", () => {
  expect(Object.keys(PRODUCT_PHOTO_DIRECTIONS).sort()).toEqual(
    PRODUCT_TYPE_IDS.filter((type) => type !== "auto").sort(),
  );
  const bank = photo("Powerbank");
  expect(bank).toContain(PRODUCT_PHOTO_DIRECTIONS.powerbank);
  expect(bank).not.toContain(PRODUCT_PHOTO_DIRECTIONS.hijab);
  expect(bank).not.toContain("For garments");
  expect(bank).toContain("Use no clothes hanger");
  const cable = photo("Kabel USB");
  expect(cable).toContain("continuous, traceable routing");
  expect(cable).not.toContain(PRODUCT_PHOTO_DIRECTIONS.top);
});

test("short identical hanging labels generate different physical hangers for each garment", () => {
  for (const type of ["top", "bottom", "outerwear", "dress", "hijab"] as const)
    expect(
      presentationOptions(type).find((option) => option.value === "hanger")
        ?.label,
    ).toBe("Digantung");
  const setting = {
    ...createProductPresentation("p"),
    presentation: "hanger" as const,
  };
  expect(photo("Kemeja", setting)).toContain("gently curved shoulder hanger");
  expect(photo("Jaket", setting)).toContain("broad contoured coat hanger");
  expect(photo("Celana", setting)).toContain("two discreet padded clips");
  expect(photo("Jilbab", setting)).toContain("smooth scarf bar");
  expect(photo("Dress", setting)).toContain(
    "existing straps with non-slip notches",
  );
  expect(photo("Jilbab", setting)).not.toContain("two discreet padded clips");
});

test("explicit torso and head forms remain allowed in product-only photos without a living model", () => {
  const torso = photo("Kemeja", {
    ...createProductPresentation("p"),
    presentation: "dress_form",
    displayMaterial: "linen",
  });
  expect(torso).toContain(
    "Retain the explicitly selected inanimate retail form",
  );
  expect(torso).toContain("linen-covered tailoring form");
  expect(torso).toContain("Fit the support to the original garment");
  expect(torso).not.toContain("Remove unselected mannequins");
  expect(torso).not.toContain("remove all people and body parts even");
  const hijab = photo("Jilbab", {
    ...createProductPresentation("p"),
    presentation: "head_form",
  });
  expect(hijab).toContain("featureless inanimate head-and-shoulder");
  expect(hijab).toContain("No face details, hair");
  const pants = photo("Celana", {
    ...createProductPresentation("p"),
    presentation: "lower_body_form",
  });
  expect(pants).toContain("waist-and-leg retail display form");
  expect(pants).toContain("never split a skirt into legs");
});

test("display fixtures are restricted by category and material persists with safe old-draft defaults", () => {
  expect(
    presentationOptions("top", "standalone").some(
      (option) => option.value === "dress_form",
    ),
  ).toBe(true);
  expect(
    presentationOptions("powerbank", "standalone").some(
      (option) => option.value === "dress_form",
    ),
  ).toBe(false);
  const style = {
    ...createProductPresentation("p"),
    presentation: "dress_form" as const,
    displayMaterial: "matte_black" as const,
  };
  expect(
    productPresentationSchema.parse(JSON.parse(JSON.stringify(style))),
  ).toEqual(style);
  expect(
    productPresentationSchema.parse({ productId: "old" }).displayMaterial,
  ).toBe("matte_neutral");
  expect(
    normalizeProductPresentation(
      style,
      { id: "p", name: "Powerbank" },
      "standalone",
    ).displayMaterial,
  ).toBe("matte_neutral");
});

test("white photography uses grounded contact shadows while transparent output retains clean alpha", () => {
  const white = photo("Tumbler");
  expect(white).toContain("soft restrained contact shadow");
  expect(white).toContain("large diffused key light");
  expect(white).toContain("No plastic CGI finish");
  const transparent = generateProductPhotoPrompt(
    { ...input, background: "transparent" },
    { id: "p", name: "Tumbler" },
    createProductPresentation("p"),
  );
  expect(transparent).toContain("genuine alpha transparency");
  expect(transparent).toContain(
    "No painted checkerboard, background, floor, external shadow",
  );
  expect(transparent).not.toContain("soft restrained contact shadow");
});
