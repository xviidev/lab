import { expect, test } from "vitest";
import { createStoryboard, storyboardSchema } from "@evetry/core/storyboard";
import {
  currentModel,
  EVA,
  EVA_MODEL,
  MODEL_PRESETS,
  modelIdentityPrompt,
  TORI,
  TORI_MODEL,
} from "./model-presets";
import { generateFashionPrompt } from "./engine/fashion-prompt";
import { DEFAULT_SETTINGS } from "./mix-match/outfit-config";
import {
  restoreDraftValue,
  createDefaultDraft,
} from "./mix-match/mix-match-draft";
import { buildStoryboardPrimary } from "./storyboard/storyboard-engine";
import type { CuratedProduct } from "@evetry/core/types";

test("restored preset identity stays canonical while user uploads remain editable", () => {
  const draft = createDefaultDraft();
  draft.settings.modelPersona = {
    ...TORI_MODEL,
    name: "Old name",
    gender: "female",
    imageUrl: null,
  };
  expect(
    restoreDraftValue(JSON.parse(JSON.stringify(draft)), []).draft.settings
      .modelPersona,
  ).toEqual(TORI_MODEL);
  const customized = {
    ...EVA_MODEL,
    sourceType: "local" as const,
    name: "Model sendiri",
    imageUrl: "data:image/png;base64,AA==",
  };
  expect(currentModel(customized)).toEqual(customized);
  expect(modelIdentityPrompt(customized)).toContain(
    "attached model reference image",
  );
  expect(modelIdentityPrompt(customized)).not.toContain(customized.name);
  const copy = currentModel(TORI_MODEL);
  copy.name = "Changed";
  expect(TORI_MODEL.name).toBe("Tori");
});

test("prompts are generic and use model images without names or physical descriptions", () => {
  for (const [character, model] of [
    [EVA, EVA_MODEL],
    [TORI, TORI_MODEL],
  ] as const) {
    const result = generateFashionPrompt(
      [
        {
          slotId: "top",
          slotLabel: "Atasan",
          product: { id: "p", title: "Kemeja", imageUrl: "/product.png" },
        },
      ],
      { ...DEFAULT_SETTINGS, engine: "midjourney", modelPersona: model },
    );
    expect(result.prompt).not.toContain(character.physique);
    expect(result.prompt).not.toContain(character.appearance);
    expect(result.prompt).not.toContain(character.personality);
    expect(result.prompt).not.toContain(character.characteristics);
    expect(result.prompt).not.toContain(character.name);
    expect(result.prompt).not.toMatch(/evetry|lookbook|Model description/i);
    expect(result.prompt).toContain("attached model reference image");
    expect(result.prompt.endsWith(`--ar ${DEFAULT_SETTINGS.aspectRatio}`)).toBe(
      true,
    );
  }
});

test("storyboard round-trips character ID and carries Eva or Tori through every frame", () => {
  const product: CuratedProduct = {
    id: "p",
    name: "Kemeja",
    brandName: "",
    image: "data:image/png;base64,AA==",
    minPrice: 0,
    maxPrice: 0,
    slug: "kemeja",
    rating: null,
    reviewsCount: 0,
    brandVerified: false,
    tags: [],
    marketplaces: [],
    status: "PUBLISHED",
    createdAt: "2026-10-27",
  };
  for (const [character, model] of [
    [EVA, EVA_MODEL],
    [TORI, TORI_MODEL],
  ] as const) {
    const draft = storyboardSchema.parse(
      JSON.parse(
        JSON.stringify({
          ...createStoryboard(),
          productIds: [product.id],
          model,
        }),
      ),
    );
    expect(draft.model.characterId).toBe(character.id);
    expect(draft.model.portraitUrl).toBe(character.portraitUrl);
    const board = buildStoryboardPrimary(draft, [product]);
    expect(board.model.imageUrl).toBe(character.imageUrl);
    expect(board.model.portraitUrl).toBe(character.portraitUrl);
    for (const prompt of [board.primaryPhotoPrompt]) {
      expect(prompt).toContain("attached model reference image");
      expect(prompt).not.toContain(character.name);
      expect(prompt).not.toMatch(/evetry|lookbook|model description/i);
      expect(prompt).not.toContain(character.physique);
      expect(prompt).not.toContain(character.appearance);
      expect(prompt).not.toContain(character.personality);
      expect(prompt).not.toContain(character.characteristics);
    }
  }
});

test("Tanpa model never leaks preset identity even when an old draft retains a character ID", () => {
  for (const preset of MODEL_PRESETS) {
    const none = { ...preset, sourceType: "external" as const };
    expect(currentModel(none).characterId).toBeUndefined();
    expect(currentModel(none).imageUrl).toBeNull();
    expect(currentModel(none).portraitUrl).toBeUndefined();
    expect(modelIdentityPrompt(none)).toBe("");
  }
});
