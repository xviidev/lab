import { expect, test } from "vitest";
import {
  createProductPresentation,
  productPresentationSchema,
} from "@evetry/core/product-presentation";
import {
  productReferencePhotos,
  selectedReferencePhotos,
  slotReferencePhotos,
} from "./product-reference-photos";
import { lookbookDocumentReferences } from "../engine/lookbook-sheet";
import type { SlotState } from "../types";

const product = {
  id: "p",
  title: "Kemeja",
  imageUrl: "front.png",
  photos: [
    { id: "front", src: "front.png", label: "Depan" },
    { id: "back", src: "back.png", label: "Belakang" },
    { id: "detail", src: "detail.png", label: "Detail" },
  ],
};
const selection = [
  { photoId: "front", view: "front" as const },
  { photoId: "back", view: "back" as const },
];
function slot(): SlotState {
  return { slotId: "top", slotLabel: "Atasan", product };
}

test("legacy slots show only the primary photo, even when the library contains extra photos", () => {
  expect(slotReferencePhotos(slot()).map((photo) => photo.src)).toEqual([
    "front.png",
  ]);
  expect(
    productReferencePhotos({ ...product, photos: [product.photos[1]] }).map(
      (photo) => photo.src,
    ),
  ).toEqual(["front.png", "back.png"]);
});

test("product photo settings override legacy workflow labels and new selections only need photo IDs", () => {
  const photos = product.photos.map((photo) => ({
    ...photo,
    view: photo.id === "front" ? ("front" as const) : ("back" as const),
  }));
  const selected = selectedReferencePhotos(photos, [
    { photoId: "front", view: "back" },
    { photoId: "back" },
  ]);
  expect(selected.map((photo) => photo.viewLabel)).toEqual([
    "FRONT VIEW",
    "BACK VIEW",
  ]);
  expect(selectedReferencePhotos(photos)[0].viewLabel).toBe("FRONT VIEW");
  expect(
    productPresentationSchema.parse({
      ...createProductPresentation("p"),
      referencePhotos: [{ photoId: "front" }],
    }).referencePhotos,
  ).toEqual([{ photoId: "front" }]);
});
test("selected views preserve explicit order, deduplicate sources, and exclude unselected images", () => {
  const photos = selectedReferencePhotos(
    product.photos,
    [...selection].reverse(),
  );
  expect(photos.map((photo) => [photo.src, photo.viewLabel])).toEqual([
    ["back.png", "BACK VIEW"],
    ["front.png", "FRONT VIEW"],
  ]);
  expect(
    selectedReferencePhotos(product.photos, [selection[0], selection[0]]),
  ).toHaveLength(1);
});
test("removed photos fall back to the current primary only when no selected source remains", () => {
  expect(
    selectedReferencePhotos([product.photos[0]], [selection[1]])[0].src,
  ).toBe("front.png");
  expect(
    selectedReferencePhotos([product.photos[1]], selection).map(
      (photo) => photo.src,
    ),
  ).toEqual(["back.png"]);
});
test("several photos retain one product number while the following product keeps its own number", () => {
  const first = {
    ...slot(),
    presentation: {
      ...createProductPresentation("p"),
      referencePhotos: selection,
    },
  };
  const second = {
    ...slot(),
    slotId: "bottom" as const,
    product: { id: "p2", title: "Celana", imageUrl: "trousers.png" },
  };
  const refs = lookbookDocumentReferences([first, second]);
  expect(refs.map((ref) => ref.src)).toEqual([
    "front.png",
    "back.png",
    "trousers.png",
  ]);
  expect(refs.map((ref) => ref.tag?.split(" · ")[0])).toEqual([
    "#1",
    "#1",
    "#2",
  ]);
  expect(refs.map((ref) => ref.viewLabel)).toEqual([
    "FRONT VIEW",
    "BACK VIEW",
    "PRIMARY PHOTO",
  ]);
});
test("portable presentation settings reject empty selections, duplicate IDs and unknown views", () => {
  const value = createProductPresentation("p");
  expect(
    productPresentationSchema.parse({ ...value, referencePhotos: selection })
      .referencePhotos,
  ).toEqual(selection);
  for (const referencePhotos of [
    [],
    [selection[0], selection[0]],
    [{ photoId: "front", view: "invented" }],
  ])
    expect(
      productPresentationSchema.safeParse({ ...value, referencePhotos })
        .success,
    ).toBe(false);
});
