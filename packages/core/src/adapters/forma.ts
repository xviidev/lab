/** Lab library -> Forma. Provider metadata stops here, never enters the editor. */
import {
  adaptFormaData,
  type FormaDataAdapter,
  type FormaProduct,
} from "@evetry/forma/data";
import type { Workspace } from "../workspaces";
import { sparkCategoryName } from '../product-presentation';

type Library = Pick<Workspace, "products" | "collections" | "shortCodes">;
export const workspaceFormaAdapter: FormaDataAdapter<Library> = {
  id: "lab-workspace",
  adapt(input) {
    const shortcode = (type: string, id: string) => {
      const code = input.shortCodes
        ?.filter((code) => code.targetType === type && code.target === id)
        .sort((a, b) => b.year - a.year || b.code - a.code)[0];
      return code ? { value: String(code.code), year: code.year } : undefined;
    };
    const allProducts = new Map(
      input.products.map((product) => [product.id, product]),
    );
    for (const collection of input.collections)
      for (const product of collection.products) {
        if (!allProducts.has(product.id)) allProducts.set(product.id, product);
      }
    const products: FormaProduct[] = [...allProducts.values()].map(
      (product) => ({
        id: product.id,
        name: product.name,
        image: product.image,
        brand: product.brandName,
        category: product.sparkCategory || product.categoryName
          ? { name: product.sparkCategory ? sparkCategoryName(product) : product.categoryName ?? '', icon: product.categoryIcon }
          : undefined,
        price: { min: product.minPrice, max: product.maxPrice },
        rating: product.rating,
        reviewsCount: product.reviewsCount,
        shortcode: shortcode("product", product.id),
      }),
    );
    return {
      version: 1,
      products,
      collections: input.collections.map((collection) => ({
        id: collection.id,
        title: collection.title,
        image: collection.featuredImage,
        productIds: [
          ...new Set(collection.products.map((product) => product.id)),
        ],
        shortcode: shortcode("collection", collection.id),
      })),
    };
  },
};
export function formaDataFromWorkspace(workspace: Library) {
  return adaptFormaData(workspaceFormaAdapter, workspace);
}
