import { expect, test } from "vitest";
import {
  createStoryboard,
  createStoryboardDirection,
  createStoryboardProductStyle,
  storyboardSchema,
} from "@evetry/core/storyboard";
import type { CuratedProduct } from "@evetry/core/types";
import { buildStoryboard } from "./storyboard-engine";
import { withEnglishImageText } from "../engine/image-text";
import {
  detailOptions,
  productDirectionType,
} from "@evetry/core/product-presentation";

const product: CuratedProduct = {
  id: "shirt",
  name: "Kemeja navy",
  brandName: "Brand asli",
  categoryName: "Atasan",
  image: "data:image/png;base64,AA==",
  description: "Katun tenun",
  attributeJson: '{"collar":"button-down"}',
  minPrice: 0,
  maxPrice: 0,
  slug: "kemeja",
  rating: null,
  reviewsCount: 0,
  brandVerified: false,
  tags: [],
  marketplaces: [],
  status: "PUBLISHED",
  createdAt: "2026-10-28",
};
function draft() {
  return {
    ...createStoryboard(),
    productIds: [product.id],
    primaryImageUrl: "data:image/png;base64,AA==",
  };
}

test("top styling, selected details, optics and crop restrictions reach still prompts while motion uses the approved image", () => {
  const input = draft();
  input.frames[0].direction = {
    ...createStoryboardDirection(),
    shotType:
      "upper-body fashion photograph focused on the top, framed from shoulders to hips",
    lens: "85mm",
    angle: "detail_level",
    hideFace: true,
    productStyles: [
      {
        ...createStoryboardProductStyle(product.id),
        wearing: "Tuck the top into the bottom garment.",
        sleeves: "rolled",
        fastening: "closed",
        visibleDetails: ["collar", "cuffs", "texture"],
      },
    ],
  };
  const frame = buildStoryboard(input, [product]).frames[0];
  for (const prompt of [frame.imagePrompt]) {
    expect(prompt).toContain("Tuck the top");
    expect(prompt).toContain("collar, cuffs, texture");
    expect(prompt).toContain("Roll the existing sleeves");
    expect(prompt).toContain("existing visible buttons");
    expect(prompt).toContain("face and head outside");
    expect(prompt).toContain("Lens look: 85mm");
    expect(prompt).toContain("The selected crop takes priority over pose and background coverage");
  }
  expect(frame.videoPrompt).not.toContain("Tuck the top");
  expect(buildStoryboard(input, [product]).primaryPhotoPrompt).toContain(
    product.attributeJson,
  );
  expect(buildStoryboard(input, [product]).primaryPhotoPrompt).toContain(
    product.description,
  );
});

test("dual keyframes preserve English copy, typography and placement without conflicting no-text instructions", () => {
  const input = draft();
  input.frames[0].keyframeMode = "start_end";
  input.frames[0].endVisual = "Produk tetap utuh dengan pose sedikit bergeser.";
  input.frames[0].direction = {
    ...createStoryboardDirection(),
    textMode: "english",
    textContent: "Everyday comfort",
    textPosition: "top_right",
    typography: "clean_sans",
  };
  const frame = buildStoryboard(input, [product]).frames[0];
  for (const prompt of [frame.imagePrompt, frame.endImagePrompt!]) {
    expect(prompt).toContain("English only");
    expect(prompt).toContain('"Everyday comfort"');
    expect(prompt).toContain("Placement: top right");
    expect(prompt).not.toContain("watermark or text.");
    expect(prompt).toContain("identical wording");
  }
  expect(frame.videoPrompt).toContain("approved English copy unchanged");
});

test("excluded products remain outside the frame and cannot be the focus or the sole visible product", () => {
  const second = { ...product, id: "second", name: "Celana" };
  const input = { ...draft(), productIds: [product.id, second.id] };
  input.frames[0].direction = {
    ...createStoryboardDirection(),
    productStyles: [
      { ...createStoryboardProductStyle(second.id), inFrame: false },
    ],
  };
  expect(
    buildStoryboard(input, [product, second]).frames[0].imagePrompt,
  ).toContain("PRODUCT 2: OUTSIDE THIS FRAME");
  input.frames[0].focusProductId = second.id;
  expect(() => buildStoryboard(input, [product, second])).toThrow(
    "produk fokus",
  );
  input.frames[0].focusProductId = null;
  input.frames[0].direction.productStyles.push({
    ...createStoryboardProductStyle(product.id),
    inFrame: false,
  });
  expect(() => buildStoryboard(input, [product, second])).toThrow(
    "sedikitnya satu produk",
  );
});

test("portable drafts preserve advanced settings, legacy frames remain usable, and duplicate style IDs fail validation", () => {
  const input = draft();
  expect(() => buildStoryboard(input, [product])).not.toThrow();
  input.frames[0].direction = {
    ...createStoryboardDirection(),
    productStyles: [createStoryboardProductStyle(product.id)],
  };
  const restored = storyboardSchema.parse(JSON.parse(JSON.stringify(input)));
  expect(restored.frames[0].direction).toEqual(input.frames[0].direction);
  input.frames[0].direction.productStyles.push(
    createStoryboardProductStyle(product.id),
  );
  expect(storyboardSchema.safeParse(input).success).toBe(false);
});

test("empty text, missing end composition, and unknown motion presets cannot generate incomplete prompts", () => {
  const input = draft();
  input.frames[0].direction = {
    ...createStoryboardDirection(),
    textMode: "english",
  };
  expect(() => buildStoryboard(input, [product])).toThrow("isi teks");
  input.frames[0].direction.textMode = "none";
  input.frames[0].keyframeMode = "start_end";
  expect(() => buildStoryboard(input, [product])).toThrow("gambar akhir");
  input.frames[0].keyframeMode = "start_only";
  input.frames[0].motionPreset = "missing-preset";
  input.frames[0].motion = "";
  expect(() => buildStoryboard(input, [product])).toThrow("gerakan yang valid");
});

test("English text policy preserves original marks and trailing engine parameters", () => {
  const prompt = withEnglishImageText("Make one photograph.\n\n--ar 4:5");
  expect(prompt).toContain("English only");
  expect(prompt).toContain("Preserve original product branding");
  expect(prompt.endsWith("--ar 4:5")).toBe(true);
  expect(productDirectionType(product)).toBe("top");
  expect(detailOptions("top").map((option) => option.value)).toContain(
    "collar",
  );
  expect(detailOptions("shoes").map((option) => option.value)).not.toContain(
    "collar",
  );
});
