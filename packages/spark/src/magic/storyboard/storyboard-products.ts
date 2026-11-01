import {
  resolveStoryboardPrimaryShot,
  type Storyboard,
} from "@evetry/core/storyboard";

/** Replacing a source resets only that product's styling; all other setup stays intact. */
export function changeStoryboardProduct(
  draft: Storyboard,
  previousId: string,
  nextId: string | null,
): Partial<Storyboard> {
  if (previousId === nextId) return {};
  if (nextId && draft.productIds.includes(nextId))
    throw new Error("Produk sudah dipilih.");
  const primaryShot = resolveStoryboardPrimaryShot(draft);
  const clean = <
    T extends {
      focusProductId: string | null;
      direction?: typeof primaryShot.direction;
    },
  >(
    shot: T,
  ): T => ({
    ...shot,
    focusProductId:
      shot.focusProductId === previousId ? nextId : shot.focusProductId,
    ...(shot.direction
      ? {
          direction: {
            ...shot.direction,
            productStyles: shot.direction.productStyles.filter(
              (style) => style.productId !== previousId,
            ),
          },
        }
      : {}),
  });
  return {
    productIds: draft.productIds.flatMap((id) =>
      id === previousId ? (nextId ? [nextId] : []) : [id],
    ),
    primaryShot: clean(primaryShot),
    frames: draft.frames.map(clean),
  };
}
