import { z } from "zod";

import { productPresentationSchema } from "./product-presentation";
export const storyboardProductStyleSchema = productPresentationSchema;

export const storyboardDirectionSchema = z.object({
  shotType: z.string().max(1000).default(""),
  pose: z.string().max(1000).default(""),
  angle: z
    .enum(["eye_level", "low", "high", "overhead", "detail_level"])
    .default("eye_level"),
  lens: z.enum(["35mm", "50mm", "85mm", "100mm_macro"]).default("50mm"),
  depth: z.enum(["sharp", "balanced", "shallow"]).default("balanced"),
  style: z
    .enum(["catalogue", "editorial", "lifestyle", "macro"])
    .default("catalogue"),
  lighting: z.string().max(1000).default(""),
  hideFace: z.boolean().default(false),
  negative: z.string().max(1500).default(""),
  textMode: z.enum(["none", "english"]).default("none"),
  textContent: z.string().max(180).default(""),
  textPosition: z
    .enum([
      "top_left",
      "top_right",
      "bottom_left",
      "bottom_right",
      "empty_space",
    ])
    .default("empty_space"),
  typography: z
    .enum(["clean_sans", "editorial_serif", "minimal_bold"])
    .default("clean_sans"),
  productStyles: z
    .array(storyboardProductStyleSchema)
    .max(12)
    .refine(
      (styles) =>
        new Set(styles.map((style) => style.productId)).size === styles.length,
      "Pengaturan produk harus unik.",
    )
    .default([]),
});

export type StoryboardDirection = z.infer<typeof storyboardDirectionSchema>;
export type StoryboardProductStyle = z.infer<
  typeof storyboardProductStyleSchema
>;
export function createStoryboardDirection(): StoryboardDirection {
  return storyboardDirectionSchema.parse({});
}
export function createStoryboardProductStyle(
  productId: string,
): StoryboardProductStyle {
  return storyboardProductStyleSchema.parse({ productId });
}
