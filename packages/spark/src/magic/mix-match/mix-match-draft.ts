import { normalizeProductPresentation } from "@evetry/core/product-presentation";
import type { CuratedProduct } from "@evetry/core/types";
import { selectLibraryProduct } from "../../product-data";
import type { ModelPersona, PromptMagicSettings, SlotState } from "../types";
import { createOutfitSlots, DEFAULT_SETTINGS } from "./outfit-config";
import { currentModel, MODEL_PRESETS } from "../model-presets";
import { productPresentationSchema } from "@evetry/core/product-presentation";

export const DRAFT_STORAGE_KEY = "evetry_mix_match_draft_v1";
export interface MixMatchDraft {
  version: 1;
  currentStep: number;
  slots: SlotState[];
  settings: PromptMagicSettings;
}

export function createDefaultDraft(): MixMatchDraft {
  return {
    version: 1,
    currentStep: 0,
    slots: createOutfitSlots(),
    settings: {
      ...DEFAULT_SETTINGS,
      modelPersona: { ...MODEL_PRESETS[0] },
    },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isModel(value: unknown): value is ModelPersona {
  return (
    isRecord(value) &&
    (value.characterId === undefined ||
      ["eva", "tori"].includes(String(value.characterId))) &&
    (value.imageUrl === null || typeof value.imageUrl === "string") &&
    (value.portraitUrl === undefined ||
      typeof value.portraitUrl === "string") &&
    ["preset", "local", "external"].includes(String(value.sourceType)) &&
    ["female", "male", "unisex"].includes(String(value.gender)) &&
    ["name", "ethnicity", "styleVibe"].every(
      (key) => typeof value[key] === "string",
    )
  );
}

export function restoreDraft(
  serialized: string,
  products: CuratedProduct[],
): { draft: MixMatchDraft; removedProducts: boolean } {
  return restoreDraftValue(JSON.parse(serialized), products);
}

export function restoreDraftValue(
  value: unknown,
  products: CuratedProduct[],
): { draft: MixMatchDraft; removedProducts: boolean } {
  if (
    !isRecord(value) ||
    value.version !== 1 ||
    !Array.isArray(value.slots) ||
    value.slots.length > 12 ||
    !isRecord(value.settings)
  )
    throw new Error("Draft tidak valid.");
  const settings = value.settings;
  if (
    !["universal", "midjourney", "flux", "stablediffusion", "flow"].includes(
      String(settings.engine),
    ) ||
    !["3:4", "4:5", "1:1", "9:16", "16:9"].includes(
      String(settings.aspectRatio),
    ) ||
    !["setting", "pose", "lighting", "shotType", "customNote"].every(
      (key) => typeof settings[key] === "string",
    ) ||
    !isModel(settings.modelPersona)
  )
    throw new Error("Pengaturan draft tidak valid.");
  let removedProducts = false;
  const slots = value.slots.map((item: unknown): SlotState => {
    if (
      !isRecord(item) ||
      typeof item.slotId !== "string" ||
      typeof item.slotLabel !== "string" ||
      (![
        "top",
        "bottom",
        "dress",
        "shoes",
        "outerwear",
        "accessory",
        "hijab",
      ].includes(item.slotId) &&
        !item.slotId.startsWith("custom_"))
    )
      throw new Error("Slot draft tidak valid.");
    const productId = isRecord(item.product) ? item.product.id : undefined;
    const product = products.find(
      (entry) => entry.id === productId && entry.status === "PUBLISHED",
    );
    if (item.product && !product) removedProducts = true;
    if (item.presentation !== undefined && !isRecord(item.presentation))
      throw new Error("Pengaturan penataan produk tidak valid.");
    const presentation =
      item.presentation === undefined || !product
        ? undefined
        : productPresentationSchema.parse({
            ...(isRecord(item.presentation) ? item.presentation : {}),
            productId: product.id,
          });
    return {
      slotId: item.slotId as SlotState["slotId"],
      slotLabel: item.slotLabel,
      product: product ? selectLibraryProduct(product) : null,
      visualDetails: product
        ? (selectLibraryProduct(product).description ?? "")
        : "",
      stylingNote:
        product && typeof item.stylingNote === "string" ? item.stylingNote : "",
      garmentJson: product?.attributeJson ?? "",
      ...(presentation && product
        ? { presentation: normalizeProductPresentation(presentation, product) }
        : {}),
    };
  });
  if (new Set(slots.map((slot) => slot.slotId)).size !== slots.length)
    throw new Error("Struktur outfit draft tidak valid.");
  return {
    draft: {
      version: 1,
      currentStep:
        typeof value.currentStep === "number" &&
        Number.isInteger(value.currentStep) &&
        value.currentStep >= 0 &&
        value.currentStep <= 3
          ? value.currentStep
          : 0,
      slots,
      settings: {
        ...(settings as unknown as PromptMagicSettings),
        modelPersona: currentModel(settings.modelPersona),
      },
    },
    removedProducts,
  };
}
