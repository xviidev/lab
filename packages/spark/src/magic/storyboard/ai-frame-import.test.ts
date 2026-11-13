import { expect, test } from "vitest";
import { createStoryboard, createStoryboardFrame } from "@evetry/core/storyboard";
import type { CuratedProduct } from "@evetry/core/types";
import { buildAiStoryboardPrompt, parseAiStoryboardJson } from "@evetry/core/storyboard";
import { buildStoryboard, storyboardText } from "./storyboard-engine";

const sampleProduct: CuratedProduct = {
  id: "prod-case-1",
  name: "Caseflip MagSafe Armor",
  slug: "caseflip-magsafe-armor",
  brandName: "Caseflip",
  brandVerified: false,
  rating: null,
  reviewsCount: 0,
  minPrice: 150000,
  maxPrice: 150000,
  tags: ["case"],
  marketplaces: [],
  description: "Casing pelindung dengan ring MagSafe dan tepi kamera menonjol.",
  image: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=",
  status: "PUBLISHED",
  createdAt: "2026-11-12",
};

test("buildAiStoryboardPrompt includes ratio, template context, guidance, product names, and chained JSON format", () => {
  const prompt = buildAiStoryboardPrompt({
    ratio: "9:16",
    productNames: ["Caseflip MagSafe Armor"],
    templateLabel: "Showcase Produk",
    templateDescription: "Fokus sisi utama lalu fitur",
    templateGuidance: "Sorot fitur yang terlihat pada foto referensi.",
  });
  expect(prompt).toContain("Caseflip MagSafe Armor");
  expect(prompt).toContain("Showcase Produk");
  expect(prompt).toContain("Sorot fitur yang terlihat pada foto referensi.");
  expect(prompt).toContain("9:16");
  expect(prompt).toContain('"startSource"');
  expect(prompt).toContain('"previous_end"');
  expect(prompt).toContain("JSON SCHEMA:");
  expect(prompt.toLowerCase()).not.toContain("gemini");
});

test("parseAiStoryboardJson parses fenced JSON and normalizes chained case frames", () => {
  const raw = [
    "```json",
    JSON.stringify({
      primaryVisual: "Front view of the MagSafe case on a clean desk.",
      continuity: "Consistent warm studio light.",
      frames: [
        {
          title: "Pembuka",
          startSource: "previous_end",
          keyframeMode: "image_only",
          seconds: 2,
          visual: "Static front view of the phone case.",
        },
        {
          title: "Putar ke Belakang",
          startSource: "previous_end",
          keyframeMode: "start_end",
          seconds: 4,
          endVisual: "Rear view showing the MagSafe ring and raised camera bezel.",
          motion: "Smoothly rotate the case to reveal the back.",
        },
      ],
    }),
    "```",
  ].join("\n");

  const parsed = parseAiStoryboardJson(raw);
  expect(parsed.primaryVisual).toBe("Front view of the MagSafe case on a clean desk.");
  expect(parsed.continuity).toBe("Consistent warm studio light.");
  expect(parsed.frames).toHaveLength(2);
  expect(parsed.frames[0]).toMatchObject({
    title: "Pembuka",
    startSource: "derived",
    keyframeMode: "image_only",
    seconds: 2,
  });
  expect(parsed.frames[1]).toMatchObject({
    title: "Putar ke Belakang",
    startSource: "previous_end",
    keyframeMode: "start_end",
    seconds: 4,
    visual: "",
  });
});

test("parseAiStoryboardJson rejects invalid JSON and incomplete frames", () => {
  expect(() => parseAiStoryboardJson("")).toThrow();
  expect(() => parseAiStoryboardJson("{bad")).toThrow();
  expect(() =>
    parseAiStoryboardJson(JSON.stringify([{ title: "Bad", startSource: "primary", keyframeMode: "start_end", motion: "Zoom" }])),
  ).toThrow();
});

test("chained previous_end frames reuse the previous frame end image without generating a new start prompt", () => {
  const draft = createStoryboard();
  draft.productIds = [sampleProduct.id];
  draft.model.sourceType = "external";
  draft.model.imageUrl = null;
  draft.primaryImageUrl = sampleProduct.image;
  const frame1 = createStoryboardFrame(0);
  frame1.title = "Sisi Awal";
  frame1.startSource = "derived";
  frame1.keyframeMode = "start_end";
  frame1.visual = "Front view of the phone case.";
  frame1.endVisual = "Angled side view showing raised bumper.";
  frame1.motion = "Rotate gently to the side.";
  frame1.endImageUrl = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";

  const frame2 = createStoryboardFrame(1);
  frame2.title = "Sisi Belakang";
  frame2.startSource = "previous_end";
  frame2.keyframeMode = "start_end";
  frame2.visual = "";
  frame2.endVisual = "Full back view showing the MagSafe ring.";
  frame2.motion = "Continue rotating from the side to the back.";

  draft.frames = [frame1, frame2];

  const board = buildStoryboard(draft, [sampleProduct]);
  expect(board.frames[1]!.startSource).toBe("previous_end");
  expect(board.frames[1]!.requiresStartImage).toBe(false);
  expect(board.frames[1]!.videoStartImageUrl).toBe(frame1.endImageUrl);
  expect(board.frames[1]!.endImagePrompt).toContain("previous shot's END FRAME");
  expect(storyboardText(board)).toContain("GAMBAR AKHIR dari klip sebelumnya");
});

test("user AI JSON with legacy startSource primary is normalized to derived and frame 1 requires its own start image", () => {
  const json = JSON.stringify({
    primaryVisual: "Vertical 9:16 studio product shot.",
    continuity: "Maintain identical lighting.",
    frames: [
      {
        title: "Firm Handheld Grip",
        seconds: 4,
        keyframeMode: "start_only",
        startSource: "primary",
        visual: "Vertical 9:16 close-up of a human hand firmly gripping the outer edges.",
        motion: "Smooth, subtle handheld micro-movement.",
      },
      {
        title: "Kickstand & Edge Tilt",
        seconds: 4,
        keyframeMode: "start_only",
        startSource: "derived",
        visual: "Vertical 9:16 medium close-up of the hand holding the lower outer edges.",
        motion: "Gentle inward camera push-in.",
      },
      {
        title: "Steady Rear Showcase",
        seconds: 4,
        keyframeMode: "start_end",
        startSource: "derived",
        visual: "Vertical 9:16 three-quarter rear angle.",
        endVisual: "Vertical 9:16 centered, straight-on rear hero hold.",
        motion: "Fluid, steady wrist rotation.",
      },
    ],
  });

  const parsed = parseAiStoryboardJson(json);
  expect(parsed.frames[0].startSource).toBe("derived");
  expect(parsed.frames[1].startSource).toBe("derived");
  expect(parsed.frames[2].startSource).toBe("derived");

  const draft = createStoryboard();
  draft.productIds = [sampleProduct.id];
  draft.model.sourceType = "external";
  draft.model.imageUrl = null;
  draft.primaryImageUrl = sampleProduct.image;
  draft.frames = parsed.frames;

  const board = buildStoryboard(draft, [sampleProduct]);
  expect(board.frames[0].startSource).toBe("derived");
  expect(board.frames[0].requiresStartImage).toBe(true);
  expect(board.frames[0].videoStartImageUrl).toBeUndefined();
  expect(board.frames[0].videoStartImageUrl).not.toBe(sampleProduct.image);
  expect(board.frames[0].imagePrompt).toContain("START FRAME for shot 1");
});
