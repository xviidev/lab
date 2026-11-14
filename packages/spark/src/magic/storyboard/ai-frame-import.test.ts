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

test("buildAiStoryboardPrompt injects user instructions and desired frame sequence", () => {
  const prompt = buildAiStoryboardPrompt({
    ratio: "9:16",
    productNames: ["Caseflip MagSafe Armor"],
    userInstruction: "Frame 1 pegang casing, Frame 2 buka kickstand kamera logamnya",
  });
  expect(prompt).toContain("USER INSTRUCTIONS & DESIRED FRAMES:");
  expect(prompt).toContain("Frame 1 pegang casing, Frame 2 buka kickstand kamera logamnya");
  expect(prompt).toContain("Prioritize the user's requested sequence");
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

test("chain_to_next generates interpolation prompt targeting next frame visual and normalizes last frame", () => {
  const json = JSON.stringify({
    primaryVisual: "Vertical 9:16 studio product shot.",
    continuity: "Maintain identical studio lighting.",
    frames: [
      {
        title: "Closed Kickstand Grip",
        seconds: 4,
        keyframeMode: "chain_to_next",
        visual: "Hand firmly gripping the dark-gray phone case with the silver kickstand closed flat.",
        motion: "Thumb gently reaches up and flicks open the brushed silver kickstand ring on the camera bezel.",
      },
      {
        title: "Open Kickstand Deployed",
        seconds: 4,
        keyframeMode: "chain_to_next",
        visual: "Hand holding the phone case with the metallic camera kickstand fully open at a 60-degree angle.",
        motion: "Rest the phone case onto the light wooden tabletop using the kickstand as support.",
      },
      {
        title: "Tabletop Steady Hold",
        seconds: 4,
        keyframeMode: "chain_to_next", // Last frame should be normalized!
        visual: "The phone case standing stably on the desk supported by the open kickstand.",
        motion: "Slow, elegant camera pull-back showcasing the complete setup.",
      },
    ],
  });

  const parsed = parseAiStoryboardJson(json);
  expect(parsed.frames[0].keyframeMode).toBe("chain_to_next");
  expect(parsed.frames[1].keyframeMode).toBe("chain_to_next");
  expect(parsed.frames[2].keyframeMode).toBe("start_only"); // Normalized from chain_to_next on last frame

  const draft = createStoryboard();
  draft.productIds = [sampleProduct.id];
  draft.model.sourceType = "external";
  draft.model.imageUrl = null;
  draft.primaryImageUrl = sampleProduct.image;
  draft.frames = parsed.frames;

  const board = buildStoryboard(draft, [sampleProduct]);

  // Frame 1: chain_to_next
  expect(board.frames[0].endImagePrompt).toBeUndefined(); // Uses Frame 2's start image instead
  expect(board.frames[0].videoPrompt).toContain("Animate the shot between the supplied START FRAME and END FRAME");
  expect(board.frames[0].videoPrompt).toContain("Interpolate smoothly between the two images, executing the physical action that bridges them.");
  expect(board.frames[0].videoPrompt).toContain("KEYFRAME TRANSITION (CHAINED ACTION):");
  expect(board.frames[0].videoPrompt).toContain("Hand holding the phone case with the metallic camera kickstand fully open"); // Frame 2 visual
  expect(storyboardText(board)).toContain("PROMPT VIDEO INTERPOLASI");

  // Frame 3: start_only (Style Hold)
  expect(board.frames[2].videoPrompt).toContain("Animate the supplied START FRAME as a single 4-second shot");
  expect(board.frames[2].videoPrompt).toContain("STYLE HOLD: Preserve this exact styling, product materials, lighting, and environment");
  expect(board.frames[2].videoPrompt).toContain("KEYFRAME START STATE (STYLE HOLD):");
});
