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
import { buildStoryboard } from "./storyboard/storyboard-engine";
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
  expect(modelIdentityPrompt(customized)).toBe("");
  const copy = currentModel(TORI_MODEL);
  copy.name = "Changed";
  expect(TORI_MODEL.name).toBe("Tori");
});

test("both model identities supply the complete profile to the lookbook without changing parameter placement", () => {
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
    expect(result.prompt).toContain(character.physique);
    expect(result.prompt).toContain(character.appearance);
    expect(result.prompt).toContain(character.personality);
    expect(result.prompt).toContain(character.characteristics);
    expect(result.prompt).toContain(
      "same face, hair, skin tone, body proportions",
    );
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
    const board = buildStoryboard(draft, [product]);
    expect(board.model.imageUrl).toBe(character.imageUrl);
    for (const frame of board.frames) {
      expect(frame.imagePrompt).toContain(character.physique);
      expect(frame.imagePrompt).toContain(character.appearance);
      expect(frame.imagePrompt).toContain(character.personality);
      expect(frame.imagePrompt).toContain(character.characteristics);
    }
  }
});

test("Tanpa model never leaks preset identity even when an old draft retains a character ID", () => {
  for (const preset of MODEL_PRESETS) {
    const none = { ...preset, sourceType: "external" as const };
    expect(currentModel(none).characterId).toBeUndefined();
    expect(currentModel(none).imageUrl).toBeNull();
    expect(modelIdentityPrompt(none)).toBe("");
  }
});
