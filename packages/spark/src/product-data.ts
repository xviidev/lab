import {
  productDirectionType,
  sparkCategoryName,
  normalizeProductPresentation,
} from "@evetry/core/product-presentation";
import type { CuratedProduct } from "@evetry/core/types";
import { libraryProductPhotos } from "@evetry/core/workspaces";
import type { ProductToolContext } from "./magic/shared/tool-context";
import type { SelectedProductItem, SlotState } from "./magic/types";

/** Empty optional fields have the same edit state as their legacy missing values. */
export function productEditorValues(product: CuratedProduct): CuratedProduct {
  return {
    ...product,
    sparkCategory: productDirectionType(product),
    description: product.description ?? "",
    notes: product.notes ?? "",
    attributeJson: product.attributeJson ?? "",
    categoryName: product.categoryName ?? "",
  };
}

/** Explicit product picks create a portable snapshot; provider metadata stays out of prompt engines. */
export function selectLibraryProduct(
  product: CuratedProduct,
): SelectedProductItem {
  return {
    id: product.id,
    title: product.name,
    brand: product.brandName,
    price: product.minPrice,
    imageUrl: product.image,
    sparkCategory: productDirectionType(product),
    categoryName: sparkCategoryName(product),
    categorySlug: productDirectionType(product),
    description: [product.description, product.notes]
      .filter(Boolean)
      .join("\n\n"),
    attributeJson: product.attributeJson ?? "",
    photos: libraryProductPhotos(product).map((photo) => ({
      id: photo.id,
      src: photo.image,
      label: photo.label,
      ...(photo.view ? { view: photo.view } : {}),
    })),
  };
}

export function productToolContext(
  product: CuratedProduct,
): ProductToolContext {
  const data = selectLibraryProduct(product);
  return {
    productId: data.id,
    sparkCategory: data.sparkCategory,
    sourceName: product.brandName,
    productName: data.title,
    description: [
      data.description,
      product.categoryName || product.sparkCategory
        ? "Kategori: " + sparkCategoryName(product)
        : "",
      product.tags.length ? "Tag: " + product.tags.join(", ") : "",
    ]
      .filter(Boolean)
      .join("\n\n"),
    attributeJson: data.attributeJson ?? "",
    references: (data.photos ?? []).map((photo) => ({
      ...photo,
      label: data.title + " · " + photo.label,
    })),
  };
}

export function resolveWorkflowContext(
  products: CuratedProduct[],
  productId: string | null,
  initialContext?: ProductToolContext,
): ProductToolContext | null {
  const id = initialContext?.productId ?? productId;
  if (initialContext && !initialContext.productId) return initialContext;
  const product = products.find(
    (item) => item.id === id && item.status === "PUBLISHED",
  );
  if (!product) return null;
  const context = productToolContext(product);
  if (!initialContext) return context;
  return {
    ...context,
    references: context.references.filter((photo) =>
      initialContext.references.some(
        (selected) => selected.id === photo.id || selected.src === photo.src,
      ),
    ),
  };
}

export function resolveOutfitProducts(
  slots: SlotState[],
  products: CuratedProduct[],
  allowContextProducts = false,
): SlotState[] {
  return slots.map((slot) => {
    const current = products.find(
      (item) => item.id === slot.product?.id && item.status === "PUBLISHED",
    );
    if (!current)
      return slot.product && !allowContextProducts
        ? { ...slot, product: null, visualDetails: "", garmentJson: "" }
        : slot;
    const product = selectLibraryProduct(current);
    return {
      ...slot,
      slotLabel: sparkCategoryName(current),
      ...(slot.presentation
        ? {
            presentation: normalizeProductPresentation(
              { ...slot.presentation, productId: current.id },
              current,
            ),
          }
        : {}),
      product,
      visualDetails: product.description ?? "",
      garmentJson: product.attributeJson ?? "",
    };
  });
}
