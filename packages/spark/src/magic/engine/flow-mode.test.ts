import { afterEach, expect, test, vi } from "vitest";
import { createDefaultDraft, restoreDraft } from "../mix-match/mix-match-draft";
import { DEFAULT_MODEL, DEFAULT_SETTINGS } from "../mix-match/outfit-config";
import type { SlotState } from "../types";
import { generateFashionPrompt, validateFashionOutfit } from "./fashion-prompt";
import { renderLookbookCanvas } from "./lookbook-sheet";
import { MODEL_PRESETS } from "../model-presets";

const model = {
  ...DEFAULT_MODEL,
  sourceType: "external" as const,
  imageUrl: "/should-not-load-model.png",
};
const slots: SlotState[] = [
  {
    slotId: "top",
    slotLabel: "Atasan",
    product: {
      id: "p",
      title: "Kemeja",
      imageUrl: "/product.png",
      description: "Katun",
      attributeJson: '{"color":"navy"}',
    },
    visualDetails: "stale details",
    garmentJson: '{"color":"red"}',
  },
];
afterEach(() => vi.unstubAllGlobals());

test("model-free prompts include no supplied identity and work across generators", () => {
  expect(validateFashionOutfit(slots, { ...model, imageUrl: null })).toEqual(
    [],
  );
  const result = generateFashionPrompt(slots, {
    ...DEFAULT_SETTINGS,
    engine: "flow",
    modelPersona: model,
  });
  expect(result.prompt).toContain("without a person");
  expect(result.prompt).not.toContain("Google Flow");
  expect(result.prompt).toContain("product references only");
  expect(result.prompt).not.toContain("The panel labeled MODEL");
  expect(result.prompt).not.toContain("Model description (secondary");
  expect(result.prompt).not.toContain(DEFAULT_MODEL.ethnicity);
  expect(result.prompt).toContain('"color":"navy"');
  expect(result.prompt).not.toContain("stale details");
  expect(result.prompt).not.toContain('"color":"red"');
  expect(result.prompt).not.toContain("--ar");
});

test("a missing model still blocks reference mode", () => {
  expect(
    validateFashionOutfit(slots, { ...DEFAULT_MODEL, imageUrl: null }).join(
      " ",
    ),
  ).toContain("model");
});

test("three-angle body references describe one person in the lookbook prompt", () => {
  const result = generateFashionPrompt(slots, {
    ...DEFAULT_SETTINGS,
    modelPersona: MODEL_PRESETS[0],
  });
  expect(result.prompt).toContain("front, side and back views of ONE person");
  expect(result.prompt).toContain("body proportions");
});

test("model-free sheets load and number only product photos", async () => {
  const sources: string[] = [];
  class TestImage {
    naturalWidth = 300;
    naturalHeight = 400;
    crossOrigin = "";
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    set src(value: string) {
      sources.push(value);
      queueMicrotask(() => this.onload?.());
    }
  }
  const fillText = vi.fn();
  const canvas = {
    width: 0,
    height: 0,
    getContext: () => ({
      scale: vi.fn(),
      fillRect: vi.fn(),
      fillText,
      drawImage: vi.fn(),
    }),
    toDataURL: () => "data:image/png;base64,AA==",
  };
  vi.stubGlobal("Image", TestImage);
  vi.stubGlobal("window", { setTimeout, clearTimeout });
  vi.stubGlobal("document", { createElement: () => canvas });
  expect(await renderLookbookCanvas({ model, slots })).toBe(canvas);
  expect(sources).toEqual(["/product.png"]);
  expect(fillText.mock.calls.some(([text]) => text === "#1 · Atasan")).toBe(
    true,
  );
  expect(
    fillText.mock.calls.some(([text]) => String(text).startsWith("MODEL ·")),
  ).toBe(false);
});

test("Flow model selection remains portable in the outfit draft", () => {
  const draft = createDefaultDraft();
  draft.settings.engine = "flow";
  draft.settings.modelPersona = { ...model, imageUrl: null };
  expect(
    restoreDraft(JSON.stringify(draft), []).draft.settings.modelPersona
      .sourceType,
  ).toBe("external");
});
