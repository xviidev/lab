import {
  createStoryboardFrame,
  type StoryboardFrame,
} from "@evetry/core/storyboard";
import type { CuratedProduct } from "@evetry/core/types";
import { libraryProductPhotos } from "@evetry/core/workspaces";

/** Photo identity is chosen by the user; photo count never establishes a rear view. */
export function storyboardRearPhotos(products: CuratedProduct[]) {
  return products.flatMap((product) =>
    libraryProductPhotos(product).map((photo) => ({
      value: JSON.stringify([product.id, photo.id]),
      label: `${product.name} · ${photo.label}`,
      image: photo.image,
      reference: { productId: product.id, photoId: photo.id },
    })),
  );
}

export function createStoryboardRearFrame(
  index: number,
  reference: NonNullable<StoryboardFrame["rearReference"]>,
  bodyFraming?: StoryboardFrame["bodyFraming"],
): StoryboardFrame {
  return {
    ...createStoryboardFrame(index),
    title: "Rear View",
    visual:
      "Show the rear of the selected product exactly as established by its designated REAR REFERENCE. Begin already facing away from the camera; keep other outfit items within their supported views or outside the crop.",
    motion:
      "Hold the established rear view with a minimal natural weight shift. Do not turn from front to back or expose unseen side construction.",
    endVisual:
      "Hold the same source-supported rear view, preserving every visible detail and the original crop.",
    rearReference: reference,
    focusProductId: reference.productId,
    bodyFraming,
  };
}
