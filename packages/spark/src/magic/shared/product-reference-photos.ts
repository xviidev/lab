import {
  PRODUCT_PHOTO_VIEWS,
  type ProductPresentation,
  type ProductPhotoView,
} from "@evetry/core/product-presentation";
import type { SelectedProductItem, SlotState } from "../types";

export const MAX_DOCUMENT_PRODUCT_PHOTOS = 24;
export type ReferencePhotoSelection = NonNullable<
  ProductPresentation["referencePhotos"]
>[number];
export type SourcePhoto = {
  id: string;
  src: string;
  label: string;
  view?: ProductPhotoView;
};

export function productReferencePhotos(
  product: Pick<SelectedProductItem, "imageUrl" | "photos">,
): SourcePhoto[] {
  const primary = product.photos?.find(
    (photo) => photo.src === product.imageUrl,
  ) ?? { id: "primary", src: product.imageUrl, label: "Foto utama" };
  return [
    ...new Map(
      [primary, ...(product.photos ?? [])]
        .filter((photo) => photo.src)
        .map((photo) => [photo.src, photo]),
    ).values(),
  ];
}

/** Resolve selections against today's library. Missing sources never borrow another product's photo. */
export function selectedReferencePhotos(
  photos: readonly SourcePhoto[],
  selection?: ProductPresentation["referencePhotos"],
) {
  const selected = (selection ?? []).flatMap((item) => {
    const photo = photos.find((photo) => photo.id === item.photoId);
    const view =
      photo?.view ??
      item.view ??
      (photo === photos[0] ? "primary" : "reference");
    return photo
      ? [
          {
            ...photo,
            view,
            viewLabel: PRODUCT_PHOTO_VIEWS.find(
              (option) => option.value === view,
            )!.caption,
          },
        ]
      : [];
  });
  const unique = [
    ...new Map(selected.map((photo) => [photo.src, photo])).values(),
  ];
  if (unique.length) return unique;
  return photos[0]
    ? [
        {
          ...photos[0],
          view: photos[0].view ?? "primary",
          viewLabel: PRODUCT_PHOTO_VIEWS.find(
            (option) => option.value === (photos[0].view ?? "primary"),
          )!.caption,
        },
      ]
    : [];
}

export function slotReferencePhotos(slot: SlotState) {
  return slot.product
    ? selectedReferencePhotos(
        productReferencePhotos(slot.product),
        slot.presentation?.referencePhotos,
      )
    : [];
}
