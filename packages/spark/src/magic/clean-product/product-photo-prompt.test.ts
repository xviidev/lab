import { expect, test } from "vitest";
import {
  createProductPresentation,
  presentationOptions,
} from "@evetry/core/product-presentation";
import type { CleanProductInput } from "../engine/clean-product-prompt";
import {
  generateProductPhotoPrompt,
  photoPresentation,
} from "./product-photo-prompt";

const source = { id: "power", name: "Powerbank USB-C" };
const input: CleanProductInput = {
  hasImage: true,
  referenceCount: 2,
  target: "Powerbank USB-C",
  attributeJson: '{"port":"USB-C"}',
  productType: "auto",
  presentation: "auto",
  background: "white",
  aspectRatio: "4:5",
};

test("Foto Produk emits shared device controls, source facts and product-only boundaries", () => {
  const prompt = generateProductPhotoPrompt(input, source, {
    ...createProductPresentation(source.id),
    presentation: "lying",
    orientation: "three_quarter",
    deviceState: "charging",
    connection: "connected",
    visibleDetails: ["ports"],
    quantity: 2,
  });
  expect(prompt).toContain('"port": "USB-C"');
  expect(prompt).toContain("Device state: charging");
  expect(prompt).toContain("Connection: connected");
  expect(prompt).toContain("Quantity: 2");
  expect(prompt).toContain("three quarter");
  expect(prompt).toContain("Remove people, hands");
  expect(prompt).toContain("pure white");
  expect(prompt).toContain("No captions");
  expect(prompt).not.toContain("Human interaction requires");
});

test("standalone choices and prompt exclude unsupported human and prop presentations", () => {
  for (const type of ["top", "powerbank", "phone_case", "tumbler"] as const) {
    expect(
      presentationOptions(type, "standalone").map((option) => option.value),
    ).not.toEqual(expect.arrayContaining(["held"]));
    expect(
      presentationOptions(type, "standalone").some((option) =>
        ["worn", "held", "in_use", "installed", "mounted", "pedestal"].includes(
          option.value,
        ),
      ),
    ).toBe(false);
  }
  const prompt = generateProductPhotoPrompt(
    { ...input, background: "transparent" },
    source,
    {
      ...createProductPresentation(source.id),
      inFrame: false,
      presentation: "held",
      wearing: "Hold the device",
    },
  );
  expect(prompt).toContain("genuine alpha transparency");
  expect(prompt).not.toContain("Hold the device");
  expect(prompt).not.toContain("OUTSIDE THIS FRAME");
  expect(prompt).toContain("Show the complete product by itself");
});

test("old clean drafts migrate and settings remain attached to their product", () => {
  expect(photoPresentation("a", null, "spread").presentation).toBe("flat_lay");
  expect(photoPresentation("a", null, "hanger").presentation).toBe("hanger");
  expect(
    photoPresentation(
      "b",
      { ...createProductPresentation("a"), deviceState: "charging" },
      "auto",
    ).deviceState,
  ).toBe("as_reference");
  expect(
    photoPresentation(
      "a",
      { productId: "a", orientation: "impossible" },
      "standalone",
    ).orientation,
  ).toBe("as_reference");
  expect(() =>
    generateProductPhotoPrompt(
      { ...input, hasImage: false },
      source,
      createProductPresentation(source.id),
    ),
  ).toThrow();
  expect(() =>
    generateProductPhotoPrompt(
      { ...input, attributeJson: "[]" },
      source,
      createProductPresentation(source.id),
    ),
  ).toThrow();
});

test("explicit garment folding and cable coiling reach the clean prompt without contradictory unfolding", () => {
  const folded = generateProductPhotoPrompt(
    input,
    { id: "p", name: "Kemeja" },
    {
      ...createProductPresentation("p"),
      presentation: "folded",
      quantity: 3,
      layout: "stack",
    },
  );
  expect(folded).toContain("Fold the original textile deliberately");
  expect(folded).toContain("Stack only physically stackable");
  expect(folded).not.toContain("Unfold incidental folds");
  const cable = generateProductPhotoPrompt(
    input,
    { id: "p", name: "Kabel USB" },
    { ...createProductPresentation("p"), cableLayout: "loose_coil" },
  );
  expect(cable).toContain("Coil the original cable loosely");
  expect(cable).not.toContain("Fold the original textile deliberately");
});
