/** Provider-neutral, local data boundary. No transport, persistence, or UI dependencies. */
import { z } from "zod";
import type {
  StudioProductInput,
  StudioCollectionInput,
  StudioShortCode,
} from "./studio-types";

const id = z.string().min(1).max(500);
export const formaImageSchema = z
  .string()
  .refine(
    (value) =>
      !value ||
      /^data:image\/(?:png|jpeg|webp|svg\+xml)[;,]/.test(value) ||
      /^\/models\/[\w.-]+$/.test(value),
    "Forma membutuhkan gambar lokal.",
  );
const shortcode = z.object({
  value: z.string().min(1).max(100),
  year: z.number().int().min(2000).max(9999).optional(),
});
export const formaProductSchema = z.object({
  id,
  name: z.string().min(1).max(300),
  image: formaImageSchema,
  brand: z.string().nullable().optional(),
  category: z
    .object({
      name: z.string(),
      parentName: z.string().nullable().optional(),
      icon: formaImageSchema.nullable().optional(),
    })
    .optional(),
  price: z
    .object({
      min: z.number().finite().nonnegative(),
      max: z.number().finite().nonnegative(),
    })
    .refine((p) => p.max >= p.min, "Rentang harga tidak valid."),
  rating: z.number().finite().min(0).max(5).nullable().optional(),
  reviewsCount: z.number().int().nonnegative().optional(),
  shortcode: shortcode.optional(),
});
export const formaCollectionSchema = z.object({
  id,
  title: z.string().min(1).max(300),
  image: formaImageSchema.nullable().optional(),
  productIds: z.array(id).max(200),
  shortcode: shortcode.optional(),
});
export const formaDataSchema = z
  .object({
    version: z.literal(1),
    products: z.array(formaProductSchema).max(200),
    collections: z.array(formaCollectionSchema).max(100),
  })
  .superRefine((data, ctx) => {
    const products = new Set<string>();
    data.products.forEach((product, index) => {
      if (products.has(product.id))
        ctx.addIssue({
          code: "custom",
          path: ["products", index, "id"],
          message: "ID produk ganda.",
        });
      products.add(product.id);
    });
    const collections = new Set<string>();
    data.collections.forEach((collection, index) => {
      if (collections.has(collection.id))
        ctx.addIssue({
          code: "custom",
          path: ["collections", index, "id"],
          message: "ID koleksi ganda.",
        });
      collections.add(collection.id);
      const members = new Set<string>();
      collection.productIds.forEach((member, memberIndex) => {
        if (!products.has(member) || members.has(member))
          ctx.addIssue({
            code: "custom",
            path: ["collections", index, "productIds", memberIndex],
            message: "Referensi produk tidak valid.",
          });
        members.add(member);
      });
    });
  });
export type FormaData = z.infer<typeof formaDataSchema>;
export type FormaProduct = z.infer<typeof formaProductSchema>;
export type FormaCollection = z.infer<typeof formaCollectionSchema>;
export interface FormaDataAdapter<Input> {
  readonly id: string;
  adapt(input: Input): FormaData;
}
export function adaptFormaData<Input>(
  adapter: FormaDataAdapter<Input>,
  input: Input,
): FormaData {
  return formaDataSchema.parse(adapter.adapt(input));
}

/** Internal compatibility projection for the preserved Studio engines/templates. */
export function resolveFormaData(input: FormaData) {
  const data = formaDataSchema.parse(input);
  const products: StudioProductInput[] = data.products.map((product) => ({
    id: product.id,
    name: product.name,
    image: product.image,
    brandName: product.brand,
    categoryName: product.category?.name,
    categoryParentName: product.category?.parentName,
    categoryIcon: product.category?.icon,
    minPrice: product.price.min,
    maxPrice: product.price.max,
    rating: product.rating,
    reviewsCount: product.reviewsCount,
  }));
  const byId = new Map(products.map((product) => [product.id, product]));
  const collections: StudioCollectionInput[] = data.collections.map(
    (collection) => ({
      id: collection.id,
      title: collection.title,
      featuredImage: collection.image,
      products: collection.productIds.map((id) => byId.get(id)!),
    }),
  );
  const shortCodes: StudioShortCode[] = [
    ...data.products.flatMap((product) =>
      product.shortcode
        ? [
            {
              code: product.shortcode.value,
              year: product.shortcode.year,
              targetType: "product",
              target: product.id,
            },
          ]
        : [],
    ),
    ...data.collections.flatMap((collection) =>
      collection.shortcode
        ? [
            {
              code: collection.shortcode.value,
              year: collection.shortcode.year,
              targetType: "collection",
              target: collection.id,
            },
          ]
        : [],
    ),
  ];
  return { products, collections, shortCodes };
}
