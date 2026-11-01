import { afterEach, expect, test, vi } from "vitest";
import { createDefaultDraft, restoreDraft } from "../mix-match/mix-match-draft";
import { DEFAULT_MODEL, DEFAULT_SETTINGS } from "../mix-match/outfit-config";
import type { SlotState } from "../types";
import { generateFashionPrompt, validateFashionOutfit } from "./fashion-prompt";
import {
  renderLookbookCanvas,
  exportProductReferenceDocument,
} from "./lookbook-sheet";
import { MODEL_PRESETS } from "../model-presets";
import { BACKGROUND_FRAMING_RULE } from "./background-framing";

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

test("a detailed setting cannot expand a selected waist-to-feet product crop", () => {
  const result = generateFashionPrompt(slots, {
    ...DEFAULT_SETTINGS,
    modelPersona: model,
    aspectRatio: "9:16",
    shotType: "waist-to-feet product photograph",
    setting:
      "A room with a sofa, full-height windows, wall shelves and a large carpet.",
  });
  expect(result.prompt).toContain("Frame only from the waistband to the feet");
  expect(result.prompt).toContain(BACKGROUND_FRAMING_RULE);
  expect(result.prompt).toContain("entirely outside the frame");
  expect(result.prompt).toContain(
    "Do not zoom out, widen the shot, shrink the subject",
  );
  expect(result.prompt).toContain("A room with a sofa");
});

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
  expect(result.prompt).toContain("All supplied views show the same person");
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
      strokeRect: vi.fn(),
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
  expect(fillText.mock.calls.some(([text]) => text === "#1 · TOP")).toBe(true);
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

test("product documents keep two large ordered photos per row with page margins", async () => {
  const sources: string[] = [];
  class TestImage {
    naturalWidth = 300;
    naturalHeight = 400;
    crossOrigin = "";
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    set src(value: string) {
      sources.push(value);
      queueMicrotask(() =>
        value === "/bad.png" ? this.onerror?.() : this.onload?.(),
      );
    }
  }
  const context = {
    scale: vi.fn(),
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    fillText: vi.fn(),
    drawImage: vi.fn(),
  };
  const toDataURL = vi.fn(() => "data:image/png;base64,AA==");
  const canvas = { width: 0, height: 0, getContext: () => context, toDataURL };
  vi.stubGlobal("Image", TestImage);
  vi.stubGlobal("window", { setTimeout, clearTimeout });
  vi.stubGlobal("document", { createElement: () => canvas });
  const references = Array.from({ length: 4 }, (_, index) => ({
    id: `${index}`,
    src: `/photo-${index}.png`,
    label: `Sudut ${index}`,
  }));
  expect(await exportProductReferenceDocument(references)).toBe(
    "data:image/png;base64,AA==",
  );
  expect(sources).toEqual(references.map((reference) => reference.src));
  const cells = context.strokeRect.mock.calls;
  expect(cells[0][1]).toBe(cells[1][1]);
  expect(cells[2][1]).toBe(cells[3][1]);
  expect(cells[2][1]).toBeGreaterThan(cells[1][1]);
  expect(cells[0][0]).toBe(cells[2][0]);
  expect(cells[0][2]).toBeGreaterThan(1200);
  for (const [x, y, width, height] of cells) {
    expect(x).toBeGreaterThanOrEqual(64);
    expect(y).toBeGreaterThanOrEqual(64);
    expect(x + width).toBeLessThanOrEqual(canvas.width - 64);
    expect(y + height).toBeLessThanOrEqual(canvas.height - 64);
  }
  expect(context.fillText.mock.calls.map((call) => call[0])).toContain(
    "#4 · REFERENCE",
  );
  toDataURL.mockClear();
  await expect(
    exportProductReferenceDocument([{ ...references[0], src: "/bad.png" }]),
  ).rejects.toThrow("gagal dimuat");
  expect(toDataURL).not.toHaveBeenCalled();
});

test("document keeps the model layout above two product columns", async () => {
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
  const context = {
    scale: vi.fn(),
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    fillText: vi.fn(),
    drawImage: vi.fn(),
    measureText: (text: string) => ({ width: text.length * 10 }),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
  };
  const canvas = {
    width: 0,
    height: 0,
    getContext: () => context,
    toDataURL: () => "data:image/png;base64,Y29tcG9zaXRl",
  };
  vi.stubGlobal("Image", TestImage);
  vi.stubGlobal("window", { setTimeout, clearTimeout });
  vi.stubGlobal("document", { createElement: () => canvas });
  const threeProducts = Array.from({ length: 4 }, (_, index) => ({
    ...slots[0],
    slotId: `custom_${index}` as const,
    product: { ...slots[0].product!, imageUrl: `/product-${index}.png` },
  }));
  await renderLookbookCanvas({ model: MODEL_PRESETS[0], slots: threeProducts });
  expect(sources.slice(0, 2)).toEqual([
    "/models/wanita.png",
    "/models/model-wanita-tiga-sudut.png",
  ]);
  expect(sources.slice(2)).toEqual([
    "/product-0.png",
    "/product-1.png",
    "/product-2.png",
    "/product-3.png",
  ]);
  const cells = context.strokeRect.mock.calls;
  expect(cells[0][0]).toBeLessThan(cells[1][0]);
  expect(cells[0][1]).toBe(cells[1][1]);
  expect(cells[2][1]).toBeGreaterThan(cells[1][1]);
  expect(cells[2][1]).toBe(cells[3][1]);
  expect(cells[4][1]).toBe(cells[5][1]);
  expect(cells[4][1]).toBeGreaterThan(cells[3][1]);
  expect(cells[4][0]).toBe(cells[2][0]);
  expect(cells[2][2]).toBeGreaterThan(cells[0][2]);
  const desc = cells[6];
  expect(desc[0]).toBe(cells[1][0]);
  expect(desc[1]).toBeGreaterThan(cells[1][1]);
  expect(desc[1]).toBeLessThan(cells[2][1]);
  expect(canvas.width).toBe(2806);
  expect(canvas.height).toBe(4860);
  for (const [x, y, width, height] of cells) {
    expect(x).toBeGreaterThanOrEqual(64);
    expect(y).toBeGreaterThanOrEqual(64);
    expect(x + width).toBeLessThanOrEqual(canvas.width - 64);
    expect(y + height).toBeLessThanOrEqual(canvas.height - 64);
  }
});
