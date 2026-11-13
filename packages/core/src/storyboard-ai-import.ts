import { z } from "zod";
import type { StoryboardFrame } from "./storyboard";

const aiFrameSchema = z.object({
  title: z.string().trim().min(1).max(120),
  seconds: z.number().int().min(1).max(20).optional(),
  startSource: z.preprocess(
    (val) => (val === "primary" ? "derived" : val),
    z.enum(["derived", "previous_end"]).optional(),
  ),
  keyframeMode: z.enum(["chain_to_next", "start_only", "start_end", "image_only"]).optional(),
  visual: z.string().max(2000).optional(),
  endVisual: z.string().max(2000).optional(),
  motion: z.string().max(2000).optional(),
});

const aiStoryboardObjectSchema = z.object({
  primaryVisual: z.string().trim().max(2000).optional(),
  continuity: z.string().trim().max(2000).optional(),
  frames: z.array(aiFrameSchema).min(1).max(12),
});

const aiStoryboardPayloadSchema = z.union([
  aiStoryboardObjectSchema,
  z.array(aiFrameSchema).min(1).max(12),
]);

export type AiStoryboardImportResult = {
  primaryVisual?: string;
  continuity?: string;
  frames: StoryboardFrame[];
};

export const AI_STORYBOARD_JSON_SCHEMA = {
  $schema: "http://json-schema.org/draft-07/schema#",
  title: "StoryboardPlan",
  description: "Universal sequential video storyboard plan based on attached product reference photos.",
  type: "object",
  required: ["frames"],
  properties: {
    primaryVisual: {
      type: "string",
      description: "Visual composition of the master product establishing shot matching the primary reference photos.",
    },
    continuity: {
      type: "string",
      description: "Strict consistency rules across all frames: lighting, product colors, materials, textures, and clean background.",
    },
    frames: {
      type: "array",
      minItems: 1,
      maxItems: 12,
      description: "Ordered sequence of storyboard video clips.",
      items: {
        type: "object",
        required: ["title", "visual", "motion"],
        properties: {
          title: {
            type: "string",
            description: "Short descriptive frame title (2 to 4 words).",
          },
          seconds: {
            type: "integer",
            minimum: 1,
            maximum: 20,
            default: 4,
            description: "Duration of this clip in seconds.",
          },
          keyframeMode: {
            type: "string",
            enum: ["chain_to_next", "start_only", "start_end", "image_only"],
            default: "chain_to_next",
            description: "Keyframe mode: 'chain_to_next' (recommended for continuous sequential action/transitions where this frame's ending state bridges directly into the start image of the next frame), 'start_only' (crucial for independent looks/outfits or flat lays with changing styles where each shot must HOLD on its own look without morphing), 'start_end' (for an isolated action with distinct start and end poses within this single shot), or 'image_only' (for static still photos).",
          },
          startSource: {
            type: "string",
            enum: ["derived", "previous_end"],
            description: "Origin of starting frame: 'derived' creates a standalone custom start image (ALWAYS required for frame 1, for chained transitions, and for clean jump-cuts or independent looks). Note: Only use 'previous_end' if the preceding frame used 'start_end' with an explicit end keyframe. The master photo is only an identity reference, NEVER a video keyframe.",
          },
          visual: {
            type: "string",
            description: "Concise, high-signal visual composition for this frame focusing exclusively on the subject, hand grip/pose, visible product features, and angle. Do NOT describe or invent a background (e.g. do not specify studio backdrop, desk, or walls), as the environment is strictly locked to the Master Photo reference.",
          },
          endVisual: {
            type: "string",
            description: "Target ending composition/pose reached at the end of this clip, focusing on subject pose and product state. In a sequential chain, this defines the visual state that the subsequent frame continues from. Do NOT describe background scenery.",
          },
          motion: {
            type: "string",
            description: "Physical camera and subject movement instruction. Describe the real, physical, causal action operating or moving the subject from 'visual' to 'endVisual' (e.g. thumb flipping open a kickstand, hand unzipping a bag, model turning 180 degrees). Never let features deploy or change states telekinetically without a causal action.",
          },
        },
      },
    },
  },
} as const;

export function buildAiStoryboardPrompt({
  ratio = "9:16",
  productNames = [],
  templateLabel,
  templateDescription,
  templateGuidance,
  userInstruction,
}: {
  ratio?: string;
  productNames?: string[];
  templateLabel?: string;
  templateDescription?: string;
  templateGuidance?: string;
  userInstruction?: string;
  frameModeEnabled?: boolean;
} = {}): string {
  const productLine = productNames.length
    ? `Products: ${productNames.join(", ")}.`
    : "Products: As shown in the attached reference photos.";
  const templateLine = templateLabel
    ? `Storyboard Template: ${templateLabel}${templateDescription ? ` (${templateDescription})` : ""}.`
    : "Storyboard Template: Custom sequence based on visible features in reference photos.";

  const userInstructionSection = userInstruction?.trim()
    ? [
        "",
        "USER INSTRUCTIONS & DESIRED FRAMES:",
        userInstruction.trim(),
        "Prioritize the user's requested sequence, actions, and framing above while strictly adhering to visual evidence and physical causality.",
      ]
    : [];

  return [
    "Analyze the attached product reference photos and compose a sequential video storyboard plan.",
    productLine,
    templateLine,
    `Video Aspect Ratio: ${ratio}.`,
    ...userInstructionSection,
    "",
    "CORE INSTRUCTIONS (STRICT CAUSALITY & NARRATIVE CHAINING):",
    "1. Visual Evidence & Background Discipline: Carefully inspect all attached reference photos (colors, finishes, textures, seams, buttons, and visible mechanisms). Only depict features, materials, and angles visibly supported by the references. Do NOT hallucinate unseen details, and do NOT describe or invent background scenery inside 'visual' or 'endVisual' (the background is strictly locked to the scene reference).",
    "2. Causal Physical Action & Narrative Progression (The Narrative Chain): Every video clip must have a clear cause-and-effect physical action. NEVER depict a product feature changing state (e.g., kickstand opening, zipper opening, garment turning, box opening) without the motion explicitly describing the exact human hand/finger or mechanical action that causes it. Every frame's motion must logically bridge its starting state ('visual') to its target landing state ('endVisual').",
    "3. Continuity: Maintain strict consistency in subject appearance, lighting, materials, textures, and clean background across every frame.",
    "4. Keyframe Modes & Chaining Dynamics:",
    "   - 'chain_to_next': Use for continuous sequences of the same subject/scene where Frame N's action flows directly into Frame N+1's starting visual. The motion prompt must describe the physical transition between Frame N and Frame N+1.",
    "   - 'start_only' (Style Hold): Use when frames represent different looks, outfits, or flat lays with changing styles. Each frame will hold its own look throughout the shot without morphing or transforming.",
    "   - 'start_end': Use when a single shot has its own internal start and end poses independent of other shots.",
    "   - 'image_only': Static photograph without motion.",
    "   - Note on startSource: Use 'derived' for Frame 1, for chained transitions (chain_to_next), and for clean jump-cuts between independent looks. Only use 'previous_end' if the preceding frame explicitly used 'start_end' (with an explicit target end visual).",
    "5. Language: Write all titles, visual, endVisual, motion, primaryVisual, and continuity descriptions in concise, professional English.",
    "6. Response: Return ONLY valid JSON adhering strictly to the JSON Schema below. Do not wrap with conversational text or markdown explanation outside the JSON.",
    ...(templateGuidance ? ["", "TEMPLATE GUIDANCE & INSTRUCTIONS:", templateGuidance] : []),
    "",
    "JSON SCHEMA:",
    JSON.stringify(AI_STORYBOARD_JSON_SCHEMA, null, 2),
  ].join("\n");
}

function stripJsonFence(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*\r?\n([\s\S]*?)\r?\n```$/i);
  return fenced ? fenced[1]!.trim() : trimmed;
}

export function parseAiStoryboardJson(raw: string): AiStoryboardImportResult {
  const text = stripJsonFence(raw);
  if (!text) throw new Error("Tempel JSON hasil dari AI terlebih dahulu.");
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(text);
  } catch {
    throw new Error("Format JSON tidak valid. Pastikan hanya menempel JSON yang lengkap.");
  }
  const validated = aiStoryboardPayloadSchema.safeParse(parsedJson);
  if (!validated.success) {
    throw new Error("Struktur JSON tidak sesuai format frame Storyboard.");
  }
  const payload = Array.isArray(validated.data)
    ? { frames: validated.data }
    : validated.data;

  const frames: StoryboardFrame[] = payload.frames.map((item, index) => {
    const startSource =
      index === 0
        ? "derived"
        : (item.startSource ?? "previous_end");
    const endVisual = item.endVisual?.trim() ?? "";
    const rawKeyframeMode =
      item.keyframeMode ?? (endVisual ? "start_end" : "start_only");
    const keyframeMode =
      index === payload.frames.length - 1 && rawKeyframeMode === "chain_to_next"
        ? (endVisual ? "start_end" : "start_only")
        : rawKeyframeMode;
    const visual = item.visual?.trim() ?? "";
    const motion = item.motion?.trim() ?? "";

    if (startSource !== "previous_end" && !visual) {
      throw new Error(`Frame ${index + 1} (${item.title}): "visual" wajib diisi jika tidak memakai akhir klip sebelumnya.`);
    }
    if (keyframeMode === "start_end" && !endVisual) {
      throw new Error(`Frame ${index + 1} (${item.title}): "endVisual" wajib diisi untuk mode start_end.`);
    }
    if (keyframeMode !== "image_only" && !motion) {
      throw new Error(`Frame ${index + 1} (${item.title}): "motion" wajib diisi untuk klip video.`);
    }

    return {
      id: crypto.randomUUID(),
      title: item.title,
      seconds: item.seconds ?? 4,
      motionPreset: "",
      focusProductId: null,
      startSource,
      keyframeMode,
      visual,
      endVisual,
      motion,
    };
  });

  return {
    ...(payload.primaryVisual ? { primaryVisual: payload.primaryVisual } : {}),
    ...(payload.continuity ? { continuity: payload.continuity } : {}),
    frames,
  };
}
