import { z } from "zod";
import { storyboardDirectionSchema } from "./storyboard-direction";
export {
  buildAiStoryboardPrompt,
  parseAiStoryboardJson,
  type AiStoryboardImportResult,
} from "./storyboard-ai-import";
export {
  createStoryboardDirection,
  createStoryboardProductStyle,
  storyboardDirectionSchema,
} from "./storyboard-direction";
export type {
  StoryboardDirection,
  StoryboardProductStyle,
} from "./storyboard-direction";

export const storyboardRoomHeightSchema = z.enum([
  "auto",
  "compact",
  "standard",
  "tall",
  "double_height",
]);
export type StoryboardRoomHeight = z.infer<typeof storyboardRoomHeightSchema>;

export const storyboardPrimaryShotSchema = z.object({
  visual: z.string().max(2000),
  focusProductId: z.string().nullable().default(null),
  direction: storyboardDirectionSchema.optional(),
});
export type StoryboardPrimaryShot = z.infer<typeof storyboardPrimaryShotSchema>;

export const storyboardBackgroundReferenceSchema = z.object({
  presetId: z.string().max(160).optional(),
  imageUrl: z
    .string()
    .regex(/^data:image\/(?:jpeg|png|webp);base64,/)
    .optional(),
});
export type StoryboardBackgroundReference = z.infer<
  typeof storyboardBackgroundReferenceSchema
>;

export function createStoryboardPrimaryShot(): StoryboardPrimaryShot {
  return {
    visual:
      "Show the product in a clear, detailed front view supported by the source photos. Establish the background, floor, props, light direction and shadows clearly.",
    focusProductId: null,
  };
}

export const storyboardFrameSchema = z.object({
  id: z.string().min(1),
  title: z.string().max(120),
  visual: z.string().max(2000),
  motion: z.string().max(2000),
  seconds: z.number().int().min(1).max(20),
  motionPreset: z.string().max(200).default(""),
  focusProductId: z.string().nullable().default(null),
  keyframeMode: z.enum(["start_only", "start_end", "chain_to_next", "image_only"]).default("start_only"),
  openingImage: z.object({
    title: z.string().min(1).max(120),
    visual: z.string().trim().min(1).max(2000),
    seconds: z.number().int().min(1).max(20),
    referenceInstruction: z.string().max(2000).optional(),
    imageUrl: z.string().optional(),
  }).optional(),
  startSource: z.preprocess(
    (val) => (val === "primary" ? "derived" : val),
    z.enum(["derived", "previous_end"]).optional(),
  ),
  endVisual: z.string().max(2000).default(""),
  backgroundOverride: z.string().max(2000).optional(),
  backgroundReference: storyboardBackgroundReferenceSchema.optional(),
  roomHeight: storyboardRoomHeightSchema.optional(),
  bodyFraming: z.enum(["waist_down", "full_body"]).optional(),
  rearReference: z
    .object({
      productId: z.string().min(1),
      photoId: z.string().min(1),
    })
    .optional(),
  direction: storyboardDirectionSchema.optional(),
  startImageUrl: z.string().optional(),
  endImageUrl: z.string().optional(),
  imageApprovalSignature: z.string().max(200).optional(),
});
export const storyboardSchema = z.object({
  version: z.literal(1),
  templateId: z.string().max(120).optional(),
  promptEdits: z
    .record(
      z.string().max(200),
      z.object({
        source: z.string().max(200),
        text: z.string().trim().min(1).max(200000),
      }),
    )
    .optional(),
  primaryImageUrl: z
    .string()
    .regex(/^data:image\/(?:jpeg|png|webp);base64,/)
    .optional(),
  primaryImageSignature: z.string().max(200).optional(),
  primaryShot: storyboardPrimaryShotSchema.optional(),
  backgroundReference: storyboardBackgroundReferenceSchema.optional(),
  sheetImageUrl: z
    .string()
    .regex(/^data:image\/(?:jpeg|png|webp);base64,/)
    .optional(),
  sheetApprovalSignature: z.string().max(200).optional(),
  productIds: z
    .array(z.string())
    .min(0)
    .max(12)
    .refine((ids) => new Set(ids).size === ids.length),
  ratio: z.enum(["9:16", "16:9", "1:1", "4:5"]),
  frameModeEnabled: z.boolean().default(true),
  roomHeight: storyboardRoomHeightSchema.default("standard"),
  settingPreset: z.string().max(500).default(""),
  lightingPreset: z.string().max(500).default(""),
  setting: z.string().max(2000).default(""),
  continuity: z.string().max(2000),
  model: z.object({
    portraitUrl: z
      .string()
      .refine(
        (value) =>
          /^data:image\/(?:jpeg|png|webp);base64,/.test(value) ||
          /^\/models\/[\w.-]+$/.test(value),
      )
      .optional(),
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

export function storyboardFrameSeconds(frame: Pick<StoryboardFrame, "seconds" | "openingImage">): number {
  return frame.seconds + (frame.openingImage?.seconds ?? 0);
}

export function resolveStoryboardPrimaryImage(
  draft: Storyboard,
): string | undefined {
  return (
    draft.primaryImageUrl ??
    (!draft.primaryShot ? draft.frames[0]?.startImageUrl : undefined)
  );
}

/** Snapshot legacy photo settings once; clip order must never own the master photo. */
export function resolveStoryboardPrimaryShot(
  draft: Storyboard,
): StoryboardPrimaryShot {
  if (draft.primaryShot) return draft.primaryShot;
  const first = draft.frames[0];
  return {
    visual: first?.visual || createStoryboardPrimaryShot().visual,
    focusProductId: first?.focusProductId ?? null,
    ...(first?.direction ? { direction: first.direction } : {}),
  };
}

export function createStoryboardFrame(index: number): StoryboardFrame {
  return {
    id: crypto.randomUUID(),
    title: `Frame ${index + 1}`,
    visual: "",
    motion:
      "Subtle camera movement limited to clearly visible product details.",
    seconds: 6,
    motionPreset: "",
    focusProductId: null,
    keyframeMode: "start_only",
    startSource: "derived",
    endVisual: "",
  };
}
export function createStoryboard(): Storyboard {
  return {
    version: 1,
    primaryShot: createStoryboardPrimaryShot(),
    productIds: [],
    ratio: "9:16",
    frameModeEnabled: true,
    roomHeight: "standard",
    settingPreset:
      "clean white seamless studio backdrop with an uncluttered floor and no props",
    lightingPreset:
      "soft diffused cinematic studio lighting, flattering even light on clothing textiles",
    setting: "",
    continuity:
      "Preserve product colors, scale, background and lighting across frames.",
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
        visual:
          "Show the complete source-supported product view with a clear composition.",
        motionPreset: "dolly-in",
      },
      {
        ...createStoryboardFrame(1),
        title: "Detail",
        visual:
          "Close-up of one clearly resolved detail visible in the source photos.",
        motionPreset: "rack-focus",
      },
      {
        ...createStoryboardFrame(2),
        title: "Penutup",
        visual:
          "Return to the complete supported product view with natural space around it.",
        motionPreset: "static-micro",
      },
    ],
  };
}
