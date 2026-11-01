import type { ModelPersona } from "./types";

export const MODEL_REFERENCE_VIEWS = Object.freeze([
  "front",
  "side",
  "back",
] as const);

export const TORI = Object.freeze({
  id: "tori" as const,
  name: "Tori",
  age: 25,
  heightCm: 178,
  weightKg: 68,
  imageUrl: "/models/model-pria-tiga-sudut.png",
  portraitUrl: "/models/pria.png",
  views: MODEL_REFERENCE_VIEWS,
  physique:
    "Tori is a 25-year-old man, standing 178 cm tall and weighing 68 kg. He has a well-proportioned physique, moderately broad shoulders, an upright posture, and a naturally lean, athletic build. His body proportions are balanced, giving him a masculine yet relaxed appearance.",
  appearance:
    "Tori has an oval-shaped face with a moderately defined jawline, a proportionate chin, a straight nose, and thick, dark eyebrows that naturally frame his eyes. His eyes are dark brown, with a calm and expressive gaze. He has a warm, medium-tan complexion with a naturally smooth skin texture. His hair is jet black, thick, voluminous, and slightly wavy, with a natural flow.",
  personality:
    "Tori is confident, calm, mature, and naturally charismatic. He tends to think rationally, communicates effectively, and adapts easily to different situations. He has a relaxed sense of humor and a friendly, approachable nature. Tori is also thoughtful, responsible, dependable, and genuinely attentive to the people around him.",
  characteristics:
    "Masculine, confident, mature, charismatic, friendly, calm, and dependable.",
});

export const EVA = Object.freeze({
  id: "eva" as const,
  name: "Eva",
  age: 23,
  heightCm: 165,
  weightKg: 52,
  imageUrl: "/models/model-wanita-tiga-sudut.png",
  portraitUrl: "/models/wanita.png",
  views: MODEL_REFERENCE_VIEWS,
  physique:
    "Eva is a 23-year-old woman, standing 165 cm tall and weighing 52 kg. She has a naturally slim, well-proportioned physique, gently sloping shoulders, a slender neck, and a balanced feminine silhouette. Her posture is graceful and relaxed, reflecting a natural sense of elegance.",
  appearance:
    "Eva has an oval-shaped face with soft facial contours, a slightly tapered chin, delicate cheeks, and a small, proportionate nose. Her eyes are dark brown and slightly almond-shaped, complemented by naturally curled eyelashes and well-defined dark eyebrows. She has a warm, light-medium tan complexion with a smooth, healthy-looking skin texture. Her hair is dark brown-black, long, thick, and naturally flowing with soft waves. Her lips have a natural rosy-pink tone, and her gentle smile gives her a warm and welcoming appearance.",
  personality:
    "Eva is intelligent, cheerful, gentle, and confident. She has a warm and approachable nature, communicates naturally, and easily connects with others. Eva is curious, creative, independent, and emotionally perceptive. Despite her soft and feminine demeanor, she has a strong sense of individuality, firm principles, and a mature approach to handling different situations.",
  characteristics:
    "Feminine, graceful, intelligent, cheerful, warm, independent, confident, and empathetic.",
});

export const EVA_MODEL: Readonly<ModelPersona> = Object.freeze({
  characterId: EVA.id,
  sourceType: "preset",
  imageUrl: EVA.imageUrl,
  portraitUrl: EVA.portraitUrl,
  name: EVA.name,
  gender: "female",
  ethnicity: "",
  styleVibe: "graceful, relaxed posture; warm, confident expression",
});
export const TORI_MODEL: Readonly<ModelPersona> = Object.freeze({
  characterId: TORI.id,
  sourceType: "preset",
  imageUrl: TORI.imageUrl,
  portraitUrl: TORI.portraitUrl,
  name: TORI.name,
  gender: "male",
  ethnicity: "",
  styleVibe: "upright, relaxed posture; calm, confident expression",
});
export const MODEL_PRESETS = Object.freeze([EVA_MODEL, TORI_MODEL]);

export function modelCharacter(model: ModelPersona) {
  if (model.sourceType !== "preset") return null;
  if (model.characterId === "eva") return EVA;
  if (model.characterId === "tori") return TORI;
  if ([EVA.imageUrl, "/models/wanita.png"].includes(model.imageUrl ?? ""))
    return EVA;
  if ([TORI.imageUrl, "/models/pria.png"].includes(model.imageUrl ?? ""))
    return TORI;
  return null;
}

export function currentModel(model: ModelPersona): ModelPersona {
  if (model.sourceType === "external")
    return {
      imageUrl: null,
      sourceType: "external",
      name: "Tanpa model",
      gender: "unisex",
      ethnicity: "",
      styleVibe: "",
    };
  const character = modelCharacter(model);
  if (character)
    return { ...(character.id === "eva" ? EVA_MODEL : TORI_MODEL) };
  return model;
}

export function modelIdentityPrompt(model: ModelPersona): string {
  if (model.sourceType === "external" || !model.imageUrl) return "";
  return "Use only the person shown in the attached model reference image as the identity source. All supplied views show the same person. Preserve that exact face and body proportions across every image; do not infer identity from names or written descriptions and do not invent another face. Replace corresponding clothing only for selected wearable products. For other products follow the requested placement or interaction, retaining reference clothing. Do not copy the reference background or pose unless explicitly requested.";
}

export interface ModelDescriptionSection {
  label: string;
  text: string;
}

export interface ModelDescriptionInfo {
  tag: string;
  meta: string;
  sections: ModelDescriptionSection[];
}

export function modelDescriptionInfo(
  model: ModelPersona,
): ModelDescriptionInfo {
  const character = modelCharacter(model);
  if (character) {
    const isEva = character.id === "eva";
    return {
      tag: "MODEL DESCRIPTION",
      meta: `${character.name} · ${isEva ? "Female" : "Male"}, ${character.age} yo (${character.heightCm} cm, ${character.weightKg} kg)`,
      sections: [
        {
          label: "Physique:",
          text: character.physique,
        },
        {
          label: "Appearance:",
          text: character.appearance,
        },
        {
          label: "Characteristics:",
          text: character.characteristics,
        },
      ],
    };
  }

  const genderLabel =
    model.gender === "female"
      ? "Female"
      : model.gender === "male"
        ? "Male"
        : "Unisex";
  return {
    tag: "MODEL DESCRIPTION",
    meta: `${model.name || "Model"} · ${genderLabel}${model.ethnicity ? `, ${model.ethnicity}` : ""}`,
    sections: [
      {
        label: "Style & Vibe:",
        text: model.styleVibe || "Natural fashion presentation.",
      },
      {
        label: "Visual Authority:",
        text: "Preserve the facial features, hairstyle, and body proportions shown in the reference photos consistently across all frames.",
      },
    ],
  };
}
