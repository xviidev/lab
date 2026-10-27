import { DEFAULT_MODEL, validateOutfit } from "../mix-match/outfit-config";
import type { ModelPersona, PromptMagicSettings, SlotState } from "../types";
import { generateSmartFashionPrompt } from "./prompt-engine";
import { currentModel, modelIdentityPrompt } from "../model-presets";

function sourceSlots(slots: SlotState[]): SlotState[] {
  return slots.map((slot) => ({
    ...slot,
    visualDetails: slot.product?.description ?? slot.visualDetails,
    garmentJson: slot.product?.attributeJson ?? slot.garmentJson,
  }));
}

function validationModel(model: ModelPersona): ModelPersona {
  // The preserved prompt engine validates an image path but never loads it.
  return model.sourceType === "external"
    ? { ...DEFAULT_MODEL, imageUrl: "external-model" }
    : currentModel(model);
}

export function validateFashionOutfit(
  slots: SlotState[],
  model: ModelPersona,
): string[] {
  return validateOutfit(sourceSlots(slots), validationModel(model)).map(
    (error) =>
      error.includes("Atribut JSON")
        ? "Atribut JSON produk belum valid. Perbaiki di panel Produk."
        : error,
  );
}

export function generateFashionPrompt(
  slots: SlotState[],
  settings: PromptMagicSettings,
) {
  const model = currentModel(settings.modelPersona);
  const result = generateSmartFashionPrompt(sourceSlots(slots), {
    ...settings,
    modelPersona: validationModel(model),
  });
  if (model.sourceType !== "external") {
    const identity = modelIdentityPrompt(model);
    const notes =
      identity ||
      (model.imageUrl?.includes("-tiga-sudut.png")
        ? "The MODEL reference shows front, side and back views of ONE person. Create only one person, preserving that person's body proportions and identity. The three views are not three separate models."
        : "");
    const parameters = result.prompt.match(/\n\n--ar [\d:]+$/)?.[0] ?? "";
    const prompt = parameters
      ? result.prompt.slice(0, -parameters.length)
      : result.prompt;
    return {
      ...result,
      prompt: (notes ? `${prompt}\n\n${notes}` : prompt) + parameters,
    };
  }
  return {
    ...result,
    prompt: result.prompt
      .split("\n\n")
      .flatMap((paragraph) => {
        if (
          paragraph.startsWith(
            "Model description (secondary to the identity reference):",
          )
        )
          return [];
        if (
          paragraph.startsWith(
            "The panel labeled MODEL is the identity reference:",
          )
        )
          return [
            "The attached sheet contains product references only and supplies no model identity. If a person reference is separately supplied in the destination application, preserve that person's identity and body proportions and dress them in the selected products. Otherwise present the products without a person, mannequin, or body parts. Never invent a new person. Ignore human pose and skin directions when no separate person reference is supplied.",
          ];
        return [paragraph];
      })
      .join("\n\n"),
  };
}
