import { generateProductPhotoPrompt } from "../clean-product/product-photo-prompt";
import { expect, test } from "vitest";
import {
  createProductPresentation,
  usageOptions,
} from "@evetry/core/product-presentation";
import {
  createStoryboard,
  createStoryboardDirection,
} from "@evetry/core/storyboard";
import type { CuratedProduct } from "@evetry/core/types";
import { selectLibraryProduct } from "../../product-data";
import {
  createDefaultDraft,
  restoreDraftValue,
} from "../mix-match/mix-match-draft";
import { generateFashionPrompt } from "../engine/fashion-prompt";
import { buildStoryboardPrimary } from "../storyboard/storyboard-engine";
import { COMPOSITION_OPTIONS } from "../visual-options";
import { productPresentationPrompt } from "./product-presentation-prompt";

const product: CuratedProduct = {
  id: "p",
  name: "Powerbank",
  categoryName: "Elektronik",
  categorySlug: "powerbank",
  brandName: "Brand",
  description: "Port USB-C sesuai foto.",
  image: "data:image/png;base64,AA==",
  attributeJson: '{"ports":"USB-C"}',
  minPrice: 0,
  maxPrice: 0,
  slug: "powerbank",
  rating: null,
  reviewsCount: 0,
  brandVerified: false,
  tags: [],
  marketplaces: [],
  status: "PUBLISHED",
  createdAt: "2026-10-28",
};
const noModel = {
  sourceType: "external" as const,
  imageUrl: null,
  name: "Tanpa model",
  gender: "unisex" as const,
  ethnicity: "",
  styleVibe: "",
};

test("Mix & Match and Storyboard consume identical reusable powerbank presentation data", () => {
  const presentation = {
    ...createProductPresentation(product.id),
    productType: "powerbank" as const,
    presentation: "in_use" as const,
    wearing: usageOptions("powerbank")[0].value,
    deviceState: "charging" as const,
    connection: "connected" as const,
    visibleDetails: ["ports" as const, "indicator" as const],
  };
  const draft = createDefaultDraft();
  draft.slots = [
    {
      slotId: "custom_powerbank",
      slotLabel: "Powerbank",
      product: selectLibraryProduct(product),
      presentation,
    },
  ];
  draft.settings.modelPersona = noModel;
  draft.settings.shotType = "macro product hardware detail photograph";
  const restored = restoreDraftValue(JSON.parse(JSON.stringify(draft)), [
    product,
  ]).draft;
  expect(restored.slots[0].presentation).toEqual(presentation);
  const mix = generateFashionPrompt(restored.slots, restored.settings).prompt;
  const board = createStoryboard();
  board.productIds = [product.id];
  board.primaryShot!.direction = {
    ...createStoryboardDirection(),
    shotType: draft.settings.shotType,
    productStyles: [presentation],
  };
  const story = buildStoryboardPrimary(board, [product]).primaryPhotoPrompt;
  for (const prompt of [mix, story]) {
    expect(prompt).toContain("Device state: charging");
    expect(prompt).toContain("Connection: connected");
    expect(prompt).toContain("ports, indicator");
    expect(prompt).toMatch(/do not invent wattage/i);
    expect(prompt).toContain(product.attributeJson);
    expect(prompt).not.toContain("Wear the top");
  }
});

test("waist-to-feet composition keeps both tools from widening a pants shot to show a face", () => {
  const pants = {
    ...product,
    name: "Celana",
    categoryName: "Bawahan",
    categorySlug: "celana",
  };
  const composition = COMPOSITION_OPTIONS.find(
    (option) => option.value === "waist-to-feet product photograph",
  )!;
  expect(composition).toBeDefined();
  const mix = createDefaultDraft();
  mix.settings.shotType = composition.value;
  mix.settings.modelPersona = noModel;
  mix.slots = [
    {
      slotId: "bottom",
      slotLabel: "Bawahan",
      product: selectLibraryProduct(pants),
    },
  ];
  const board = createStoryboard();
  board.productIds = [pants.id];
  board.primaryShot!.direction = {
    ...createStoryboardDirection(),
    shotType: composition.value,
    pose: mix.settings.pose,
  };
  for (const prompt of [
    generateFashionPrompt(mix.slots, mix.settings).prompt,
    buildStoryboardPrimary(board, [pants]).primaryPhotoPrompt,
  ]) {
    expect(prompt).toContain("Frame only from the waistband to the feet");
    expect(prompt).toContain("Exclude the head, face, shoulders and chest");
    expect(prompt).not.toContain("relaxed full-body");
    expect(prompt).toContain("crop takes precedence");
  }
});

test("container and passive case directions do not invent technology or garment parts", () => {
  const tumbler = {
    ...product,
    name: "Tumbler",
    categoryName: "Botol",
    categorySlug: "tumbler",
  };
  const text = productPresentationPrompt(
    {
      ...createProductPresentation(product.id),
      lidState: "open",
      contentState: "filled",
      visibleDetails: ["lid", "spout", "collar"],
    },
    tumbler,
    0,
  );
  expect(text).toContain("Lid/cap: open");
  expect(text).toContain("Contents: filled");
  expect(text).not.toContain("collar");
  const phoneCase = productPresentationPrompt(
    {
      ...createProductPresentation(product.id),
      deviceState: "on",
      presentation: "installed",
      visibleDetails: ["camera_cutout"],
    },
    { ...product, name: "Case HP", categorySlug: "phone_case" },
    0,
  );
  expect(phoneCase).toContain("camera_cutout");
  expect(phoneCase).not.toContain("Device state:");
  expect(phoneCase).toContain("Do not invent compatibility");
});

test("prompt resolves unsupported arrangements and drops wearing instructions on hangers", () => {
  const bank = productPresentationPrompt(
    {
      ...createProductPresentation(product.id),
      presentation: "open_layout",
      wearing: "Tuck the top into the bottom garment.",
    },
    product,
    0,
  );
  expect(bank).not.toContain("detachable parts");
  expect(bank).not.toContain("Tuck");
  const trousers = productPresentationPrompt(
    {
      ...createProductPresentation("pants"),
      presentation: "hanger",
      wearing: "Wear the trousers at their source waist height.",
    },
    { id: "pants", name: "Celana" },
    0,
  );
  expect(trousers).toContain("waistband clip hanger");
  expect(trousers).not.toContain("Use / interaction:");
});

test("detailed bottle display is identical in Mix & Match and Storyboard and persists in drafts", () => {
  const bottle = {
    ...product,
    name: "Tumbler",
    categoryName: "Tumbler",
    categorySlug: "tumbler",
  };
  const presentation = {
    ...createProductPresentation(bottle.id),
    quantity: 3,
    layout: "row" as const,
    spacing: "separated" as const,
    straw: "beside" as const,
    lidState: "detached" as const,
    labelFacing: "camera" as const,
  };
  const draft = createDefaultDraft();
  draft.slots = [
    {
      slotId: "custom_tumbler",
      slotLabel: "Tumbler",
      product: selectLibraryProduct(bottle),
      presentation,
    },
  ];
  draft.settings.modelPersona = noModel;
  const restored = restoreDraftValue(JSON.parse(JSON.stringify(draft)), [
    bottle,
  ]).draft;
  expect(restored.slots[0].presentation).toEqual({
    ...presentation,
    productType: "tumbler",
  });
  const board = createStoryboard();
  board.productIds = [bottle.id];
  board.primaryShot!.direction = {
    ...createStoryboardDirection(),
    productStyles: [presentation],
  };
  for (const prompt of [
    generateFashionPrompt(restored.slots, restored.settings).prompt,
    buildStoryboardPrimary(board, [bottle]).primaryPhotoPrompt,
  ]) {
    expect(prompt).toContain("Arrange the requested units in one clear row");
    expect(prompt).toContain("Spacing: separated");
    expect(prompt).toContain("original detachable straw beside");
    expect(prompt).toContain("Lid/cap: detached");
    expect(prompt).toContain("Orient the source label toward the camera");
    expect(prompt).not.toContain("Coil the original cable");
  }
});

test("library category wins over old slot and frame types in all three workflow prompts", () => {
  const source = {
    ...product,
    name: "A001",
    categoryName: "Fashion",
    categorySlug: "shirt",
    sparkCategory: "powerbank" as const,
  };
  const oldStyle = {
    ...createProductPresentation(source.id),
    productType: "top" as const,
    presentation: "hanger" as const,
    wearing: usageOptions("top")[1].value,
    deviceState: "charging" as const,
    visibleDetails: ["collar" as const, "ports" as const],
  };
  const mix = createDefaultDraft();
  mix.settings.modelPersona = noModel;
  mix.slots = [
    {
      slotId: "top",
      slotLabel: "Atasan",
      product: selectLibraryProduct(source),
      presentation: oldStyle,
    },
  ];
  const board = createStoryboard();
  board.productIds = [source.id];
  board.primaryShot!.direction = {
    ...createStoryboardDirection(),
    productStyles: [oldStyle],
  };
  const clean = generateProductPhotoPrompt(
    {
      hasImage: true,
      target: source.name,
      productType: "top",
      presentation: "hanger",
      background: "white",
      aspectRatio: "4:5",
      attributeJson: "",
    },
    source,
    oldStyle,
  );
  for (const prompt of [
    clean,
    generateFashionPrompt(mix.slots, mix.settings).prompt,
    buildStoryboardPrimary(board, [source]).primaryPhotoPrompt,
  ]) {
    expect(prompt).toContain("PRODUCT 1 (powerbank)");
    expect(prompt).toContain("Device state: charging");
    expect(prompt).not.toContain("Tuck the top");
    expect(prompt).not.toContain("two discreet padded clips");
    expect(prompt).not.toContain("Prioritize these visible details: collar");
  }
});
