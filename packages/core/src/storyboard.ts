import { z } from "zod";

export const storyboardFrameSchema = z.object({
  id: z.string().min(1),
  title: z.string().max(120),
  visual: z.string().max(2000),
  motion: z.string().max(2000),
  seconds: z.number().int().min(1).max(20),
});
export const storyboardSchema = z.object({
  version: z.literal(1),
  productIds: z
    .array(z.string())
    .min(0)
    .max(12)
    .refine((ids) => new Set(ids).size === ids.length),
  ratio: z.enum(["9:16", "16:9", "1:1", "4:5"]),
  setting: z.string().max(2000),
  continuity: z.string().max(2000),
  model: z.object({
    characterId: z.enum(["eva", "tori"]).optional(),
    sourceType: z.enum(["preset", "local", "external"]),
    imageUrl: z
      .string()
      .nullable()
      .refine(
        (value) =>
          value === null ||
          /^data:image\/(?:jpeg|png|webp);base64,/.test(value) ||
          /^\/models\/[\w.-]+$/.test(value),
      ),
    name: z.string().max(300),
    gender: z.enum(["female", "male", "unisex"]),
    ethnicity: z.string().max(300),
    styleVibe: z.string().max(1000),
  }),
  frames: z
    .array(storyboardFrameSchema)
    .min(1)
    .max(12)
    .refine(
      (frames) =>
        new Set(frames.map((frame) => frame.id)).size === frames.length,
    ),
});
export type Storyboard = z.infer<typeof storyboardSchema>;
export type StoryboardFrame = z.infer<typeof storyboardFrameSchema>;

export function createStoryboardFrame(index: number): StoryboardFrame {
  return {
    id: crypto.randomUUID(),
    title: `Frame ${index + 1}`,
    visual: "",
    motion: "Gerakan kamera perlahan; bentuk dan detail produk tetap.",
    seconds: 5,
  };
}
export function createStoryboard(): Storyboard {
  return {
    version: 1,
    productIds: [],
    ratio: "9:16",
    setting: "Studio netral, pencahayaan lembut dan warna produk akurat.",
    continuity: "Pertahankan warna, skala, latar, dan pencahayaan antarframe.",
    model: {
      sourceType: "external",
      imageUrl: null,
      name: "Tanpa model",
      gender: "unisex",
      ethnicity: "",
      styleVibe: "",
    },
    frames: [
      {
        ...createStoryboardFrame(0),
        title: "Pembuka",
        visual: "Tampilkan produk secara utuh dengan komposisi yang jelas.",
      },
      {
        ...createStoryboardFrame(1),
        title: "Detail",
        visual:
          "Close-up satu detail yang benar-benar terlihat pada foto sumber.",
      },
      {
        ...createStoryboardFrame(2),
        title: "Penutup",
        visual:
          "Kembali ke tampilan utuh produk, sisakan ruang kosong di sekitar produk.",
      },
    ],
  };
}
