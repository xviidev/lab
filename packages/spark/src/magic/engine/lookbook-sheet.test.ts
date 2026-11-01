import { afterEach, expect, test, vi } from "vitest";
import {
  renderReferenceDocument,
  renderLookbookCanvas,
} from "./lookbook-sheet";
import { createProductPresentation } from "@evetry/core/product-presentation";
import { MODEL_PRESETS } from "../model-presets";

afterEach(() => vi.unstubAllGlobals());

test("two selected photos of one product occupy both columns with their own view labels", async () => {
  const context = {
    scale: vi.fn(),
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    fillText: vi.fn(),
    drawImage: vi.fn(),
  };
  const canvas = {
    width: 0,
    height: 0,
    getContext: () => context,
    toDataURL: () => "data:image/png;base64,AA==",
  };
  vi.stubGlobal("document", { createElement: () => canvas });
  vi.stubGlobal("window", { setTimeout, clearTimeout });
  vi.stubGlobal(
    "Image",
    class {
      naturalWidth = 600;
      naturalHeight = 800;
      onload: (() => void) | null = null;
      set src(_value: string) {
        queueMicrotask(() => this.onload?.());
      }
    },
  );
  await renderLookbookCanvas({
    model: { ...MODEL_PRESETS[0], sourceType: "external", imageUrl: null },
    slots: [
      {
        slotId: "top",
        slotLabel: "Atasan",
        product: {
          id: "p",
          title: "Atasan",
          imageUrl: "front",
          photos: [
            { id: "primary", src: "front", label: "Depan" },
            { id: "back", src: "back", label: "Belakang" },
          ],
        },
        presentation: {
          ...createProductPresentation("p"),
          referencePhotos: [
            { photoId: "primary", view: "front" },
            { photoId: "back", view: "back" },
          ],
        },
      },
    ],
  });
  const draws = context.drawImage.mock.calls;
  expect(draws).toHaveLength(2);
  expect(draws[0][2]).toBe(draws[1][2]);
  expect(draws[1][1]).toBeGreaterThan(draws[0][1]);
  expect(context.fillText.mock.calls.map(([text]) => text)).toEqual(
    expect.arrayContaining([
      "FRONT VIEW",
      "BACK VIEW",
      "#1 · TOP · FRONT VIEW",
      "#1 · TOP · BACK VIEW",
    ]),
  );
});

test("12 product references and a portrait master fit without overlap and retain full image width", async () => {
  const context = {
    scale: vi.fn(),
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    fillText: vi.fn(),
    drawImage: vi.fn(),
  };
  const canvas = {
    width: 0,
    height: 0,
    getContext: () => context,
    toDataURL: () => "data:image/png;base64,AA==",
  };
  vi.stubGlobal("document", { createElement: () => canvas });
  vi.stubGlobal("window", { setTimeout, clearTimeout });
  vi.stubGlobal(
    "Image",
    class {
      naturalWidth = 900;
      naturalHeight = 1600;
      onload: (() => void) | null = null;
      set src(_value: string) {
        queueMicrotask(() => this.onload?.());
      }
    },
  );
  await renderReferenceDocument({
    references: [
      ...Array.from({ length: 12 }, (_, index) => ({
        src: `product-${index}`,
        tag: `PRODUCT ${index + 1}`,
        label: "Product",
      })),
      {
        src: "master",
        tag: "PRIMARY SCENE REFERENCE",
        label: "Scene",
        fullWidth: true,
      },
    ],
  });
  const draws = context.drawImage.mock.calls as unknown as [
    unknown,
    number,
    number,
    number,
    number,
  ][];
  const master = draws[12];
  const lastProduct = draws[11];
  expect(master[1]).toBe(64 + 28);
  expect(master[3]).toBe(2806 - 128 - 56);
  expect(master[4] / master[3]).toBeCloseTo(1600 / 900, 3);
  expect(master[2]).toBeGreaterThan(lastProduct[2] + lastProduct[4]);
  expect(canvas.height).toBeGreaterThan(master[2] + master[4]);
});
