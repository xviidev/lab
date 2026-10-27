import { readModelPhoto } from "@evetry/core/images/model-photo";
import type { CuratedProduct } from "@evetry/core/types";
import assert from "node:assert/strict";
import { onTestFinished, test } from "vitest";
import { renderCompositeCanvas } from "../engine/canvas-hd-exporter";
import { generateSmartFashionPrompt } from "../engine/prompt-engine";
import type { SlotState, TargetAiEngine } from "../types";
import { createDefaultDraft, restoreDraft } from "./mix-match-draft";
import {
  createOutfitSlots,
  DEFAULT_MODEL,
  DEFAULT_SETTINGS,
  getPreferredCategoryIds,
  validateOutfit,
} from "./outfit-config";
import { SHOT_OPTIONS } from "./shot-options";

const products: CuratedProduct[] = [
  "Kemeja biru",
  "Celana hitam",
  "Terusan krem",
].map((name, index) => ({
  id: String(index + 1),
  name,
  slug: `produk-${index}`,
  brandName: "Evetry",
  brandVerified: false,
  image: `/product-${index}.png`,
  categoryId: index === 0 ? "tops" : "bottoms",
  categoryName: index === 0 ? "Atasan" : "Bawahan",
  rating: null,
  reviewsCount: 0,
  tags: [],
  marketplaces: [],
  minPrice: 100000,
  maxPrice: 100000,
  status: "PUBLISHED",
  createdAt: "2026-10-14",
}));
const outfit = (): SlotState[] =>
  createOutfitSlots().map((slot, index) => ({
    ...slot,
    product:
      index < 2
        ? {
            id: products[index].id,
            title: products[index].name,
            imageUrl: products[index].image,
          }
        : null,
  }));

test("allows free slots and repeated products but requires at least one reference and images", () => {
  assert.throws(
    () => generateSmartFashionPrompt(createOutfitSlots(), DEFAULT_SETTINGS),
    /setidaknya satu produk/,
  );
  const slots = outfit();
  slots[1].product = slots[0].product;
  assert.deepEqual(validateOutfit(slots, DEFAULT_MODEL), []);
  assert.deepEqual(validateOutfit([slots[0]], DEFAULT_MODEL), []);
  assert.deepEqual(
    validateOutfit(
      [{ ...slots[0], slotId: "shoes", slotLabel: "Sepatu" }],
      DEFAULT_MODEL,
    ),
    [],
  );
  assert.match(
    validateOutfit(outfit(), { ...DEFAULT_MODEL, imageUrl: null }).join(" "),
    /foto model/,
  );
  const missingImage = outfit();
  missingImage[0].product!.imageUrl = "";
  assert.match(
    validateOutfit(missingImage, DEFAULT_MODEL).join(" "),
    /gambar referensi/,
  );
});

test("prompt keeps numbered references, per-item details, styling, and identity rules across engines", () => {
  const slots = outfit();
  slots[0].visualDetails = "Biru polos, lengan panjang";
  slots[0].stylingNote = "Tuck the top into the bottom garment.";
  slots.push({
    slotId: "custom_bag",
    slotLabel: "Tas",
    product: { id: "bag", title: "Tas kulit", imageUrl: "/bag.png" },
    stylingNote: "Carry on the left shoulder.",
  });
  for (const engine of [
    "universal",
    "midjourney",
    "flux",
    "stablediffusion",
  ] as TargetAiEngine[]) {
    const result = generateSmartFashionPrompt(slots, {
      ...DEFAULT_SETTINGS,
      engine,
      shotType: "full-length front-facing fashion catalogue photograph",
      customNote: "Latar tanpa properti tambahan",
    });
    assert.deepEqual(result.outfitSummary, [
      "#1 Atasan: Kemeja biru",
      "#2 Bawahan: Celana hitam",
      "#3 Tas: Tas kulit",
    ]);
    for (const expected of [
      "identity reference",
      "Product images take precedence",
      "original color, pattern",
      "Biru polos",
      "Tuck the top",
      "Carry on the left shoulder",
      "front-facing",
      "Latar tanpa properti",
      "Do not reproduce the reference sheet",
    ])
      assert.ok(result.prompt.includes(expected), `${engine}: ${expected}`);
    assert.equal(result.prompt.includes("--v 6.1"), false);
    assert.equal(result.prompt.includes("--ar 3:4"), engine === "midjourney");
    assert.equal(!!result.negativePrompt, engine === "stablediffusion");
    assert.equal(result.negativePrompt?.includes("logo") ?? false, false);
  }
});

test("accepts mixed dress and separates, or a custom accessory alone", () => {
  const slots = outfit();
  slots[4].product = { id: "bag", title: "Tas", imageUrl: "/bag.png" };
  slots[4].stylingNote = "Carry in one hand.";
  slots.push({ slotId: "hijab", slotLabel: "Hijab", product: null });
  slots.push({
    slotId: "dress",
    slotLabel: "Terusan",
    product: { id: "dress", title: "Terusan krem", imageUrl: "/dress.png" },
  });
  assert.deepEqual(validateOutfit(slots, DEFAULT_MODEL), []);
  assert.deepEqual(
    validateOutfit([{ ...slots[4], slotId: "custom_bag" }], DEFAULT_MODEL),
    [],
  );
});

test("focused compositions override full-body pose and outfit instructions across engines", () => {
  const focused = [
    {
      label: "Celana / Rok",
      expected: "the face and upper torso stay outside the frame",
    },
    { label: "Topi", expected: "the entire selected hat visible" },
    { label: "Atasan", expected: "selected top as the main subject" },
    { label: "Sepatu", expected: "the complete selected footwear" },
    {
      label: "Detail Produk",
      expected: "The full model and the complete garment do not need to appear",
    },
  ];
  for (const { label, expected } of focused) {
    const shot = SHOT_OPTIONS.find((option) => option.label.startsWith(label));
    assert.ok(shot, label);
    for (const engine of [
      "universal",
      "midjourney",
      "flux",
      "stablediffusion",
    ] as TargetAiEngine[]) {
      const result = generateSmartFashionPrompt(outfit(), {
        ...DEFAULT_SETTINGS,
        engine,
        shotType: shot.value,
      });
      assert.ok(result.prompt.includes(expected), `${engine}: ${label}`);
      assert.ok(result.prompt.includes("The chosen crop takes precedence"));
      assert.equal(
        result.prompt.includes(
          "Keep the complete outfit, including selected footwear and accessories",
        ),
        false,
      );
      assert.equal(/Pose intent:[^\n]*full-body/.test(result.prompt), false);
      assert.ok(
        result.prompt.includes("preserve model identity wherever visible"),
      );
    }
  }
});

test("full-length framing remains intact and selected background survives draft restoration", () => {
  const full = generateSmartFashionPrompt(outfit(), DEFAULT_SETTINGS);
  assert.ok(
    full.prompt.includes(
      "Keep the complete outfit, including selected footwear and accessories",
    ),
  );
  const draft = createDefaultDraft();
  draft.slots = outfit();
  draft.settings.setting =
    "clean white seamless studio backdrop with an uncluttered floor and no props";
  const restored = restoreDraft(JSON.stringify(draft), products);
  const result = generateSmartFashionPrompt(
    restored.draft.slots,
    restored.draft.settings,
  );
  assert.ok(result.prompt.includes(`Background: ${draft.settings.setting}.`));
  assert.ok(result.prompt.includes(`Lighting: ${DEFAULT_SETTINGS.lighting}.`));
});

test("category suggestions include descendants without looping on cyclic taxonomy", () => {
  assert.deepEqual(
    getPreferredCategoryIds("top", [
      { id: "tops", name: "Atasan", slug: "atasan", sortOrder: 0 },
      {
        id: "child",
        name: "Formal",
        slug: "formal",
        parentId: "tops",
        sortOrder: 1,
      },
      {
        id: "grandchild",
        name: "Kantor",
        slug: "kantor",
        parentId: "child",
        sortOrder: 2,
      },
      {
        id: "cycle",
        name: "Lainnya",
        slug: "lainnya",
        parentId: "cycle",
        sortOrder: 3,
      },
      { id: "laptop", name: "Laptop", slug: "laptop", sortOrder: 4 },
    ]),
    ["tops", "child", "grandchild"],
  );
});

test("draft restores model, scene, styling and uses current catalogue data", () => {
  const draft = createDefaultDraft();
  draft.slots = outfit();
  draft.slots[0].stylingNote = "Wear untucked.";
  draft.slots[0].visualDetails = "Biru polos";
  draft.slots[0].garmentJson = '{"color":"blue","details":{"sleeves":"long"}}';
  draft.currentStep = 2;
  draft.settings.customNote = "Pose santai";
  draft.settings.modelPersona = {
    ...DEFAULT_MODEL,
    sourceType: "local",
    imageUrl: "data:image/jpeg;base64,photo",
    name: "Model pilihan",
  };
  const restored = restoreDraft(
    JSON.stringify(draft),
    products.map((product) => ({
      ...product,
      image: "/updated.png",
      description: "Detail dari Produk",
      attributeJson: '{"material":"linen"}',
    })),
  );
  assert.equal(restored.draft.slots[0].product?.imageUrl, "/updated.png");
  assert.equal(restored.draft.slots[0].stylingNote, "Wear untucked.");
  assert.equal(restored.draft.slots[0].garmentJson, '{"material":"linen"}');
  assert.equal(restored.draft.slots[0].visualDetails, "Detail dari Produk");
  assert.equal(restored.draft.settings.customNote, "Pose santai");
  assert.equal(
    restored.draft.settings.modelPersona.imageUrl,
    draft.settings.modelPersona.imageUrl,
  );
  assert.equal(restored.draft.currentStep, 2);
  const removed = restoreDraft(JSON.stringify(draft), []);
  assert.equal(removed.removedProducts, true);
  assert.equal(removed.draft.slots[0].product, null);
  assert.equal(removed.draft.slots[0].stylingNote, "");
});

test("invalid or outdated drafts are rejected; reset creates fresh state", () => {
  for (const invalid of [
    "null",
    "{}",
    "{",
    JSON.stringify({ ...createDefaultDraft(), version: 2 }),
    JSON.stringify({
      ...createDefaultDraft(),
      settings: { engine: "unknown" },
    }),
  ])
    assert.throws(() => restoreDraft(invalid, products));
  const reset = createDefaultDraft();
  reset.settings.modelPersona.name = "Changed";
  assert.equal(
    createDefaultDraft().settings.modelPersona.name,
    "Eva",
  );
  assert.equal(
    createDefaultDraft().slots.every((slot) => slot.product === null),
    true,
  );
});

test("garment JSON accepts arbitrary object attributes and flags invalid data by slot", () => {
  const slots = [outfit()[0]];
  slots[0].garmentJson = '{"color":"blue","custom":{"sleeves":"long"}}';
  const result = generateSmartFashionPrompt(slots, DEFAULT_SETTINGS);
  assert.ok(result.prompt.includes('"custom":{"sleeves":"long"}'));
  for (const invalid of ["{", "[]", "null", '"blue"']) {
    slots[0].garmentJson = invalid;
    assert.throws(
      () => generateSmartFashionPrompt(slots, DEFAULT_SETTINGS),
      /Atribut JSON pada slot Atasan/,
    );
  }
  slots[0].garmentJson = "";
  assert.doesNotThrow(() =>
    generateSmartFashionPrompt(slots, DEFAULT_SETTINGS),
  );
  const draft = { ...createDefaultDraft(), slots: [slots[0]] };
  assert.equal(
    restoreDraft(JSON.stringify(draft), products).draft.slots.length,
    1,
  );
});

test("reference export reports all failing image panels instead of producing placeholders", async (context) => {
  const windowDescriptor = Object.getOwnPropertyDescriptor(
    globalThis,
    "window",
  );
  const imageDescriptor = Object.getOwnPropertyDescriptor(globalThis, "Image");
  class FailingImage {
    crossOrigin = "";
    onerror: (() => void) | null = null;
    onload: (() => void) | null = null;
    set src(_value: string) {
      queueMicrotask(() => this.onerror?.());
    }
  }
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: { setTimeout, clearTimeout },
  });
  Object.defineProperty(globalThis, "Image", {
    configurable: true,
    value: FailingImage,
  });
  onTestFinished(() => {
    if (windowDescriptor)
      Object.defineProperty(globalThis, "window", windowDescriptor);
    else Reflect.deleteProperty(globalThis, "window");
    if (imageDescriptor)
      Object.defineProperty(globalThis, "Image", imageDescriptor);
    else Reflect.deleteProperty(globalThis, "Image");
  });
  await assert.rejects(
    renderCompositeCanvas({ model: DEFAULT_MODEL, slots: outfit() }),
    (error: Error) =>
      error.message.includes("Model") &&
      error.message.includes("#1 Atasan") &&
      error.message.includes("#2 Bawahan"),
  );
});

test("model uploads reject unsupported and oversized files before reading them", async () => {
  await assert.rejects(
    readModelPhoto(new File([], "model.gif", { type: "image/gif" })),
    /JPG, PNG, atau WEBP/,
  );
  const large = new File([], "model.png", { type: "image/png" });
  Object.defineProperty(large, "size", { value: 11 * 1024 * 1024 });
  await assert.rejects(readModelPhoto(large), /maksimal 10 MB/);
});
