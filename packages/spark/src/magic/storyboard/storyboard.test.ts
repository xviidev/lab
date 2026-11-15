import { expect, test } from "vitest";
import { sourceSignature } from "../../source-signature";
import { createProductPresentation } from "@evetry/core/product-presentation";
import { BACKGROUND_FRAMING_RULE } from "../engine/background-framing";
import {
  createStoryboard,
  createStoryboardDirection,
  resolveStoryboardPrimaryShot,
  storyboardSchema,
} from "@evetry/core/storyboard";
import type { CuratedProduct } from "@evetry/core/types";
import { workspaceSchema } from "@evetry/core/workspaces";
import {
  buildStoryboard,
  buildStoryboardPrimary,
  storyboardText,
  storyboardDocumentOptions,
  storyboardSheetPrompt,
  STRICT_VISUAL_EVIDENCE_RULE,
} from "./storyboard-engine";
import { MODEL_PRESETS, EVA_MODEL, currentModel } from "../model-presets";
import { MOTION_PRESETS } from "./motion-presets";
import {
  createStoryboardRearFrame,
  storyboardRearPhotos,
} from "./rear-reference";
import {
  STORYBOARD_TEMPLATES,
  applyStoryboardTemplate,
  resolveStoryboardFrameBriefs,
} from "./storyboard-templates";
import {
  createDefaultDraft,
  restoreDraftValue,
} from "../mix-match/mix-match-draft";

const product: CuratedProduct = {
  id: "p",
  name: "Kemeja biru",
  brandName: "Lokal",
  image: "data:image/png;base64,AA==",
  description: "Katun tenun",
  notes: "Jahitan kontras",
  attributeJson: '{"color":"blue"}',
  minPrice: 0,
  maxPrice: 0,
  slug: "kemeja",
  rating: null,
  reviewsCount: 0,
  brandVerified: false,
  tags: ["casual"],
  marketplaces: [],
  status: "PUBLISHED",
  createdAt: "2026-10-27",
};
function selected() {
  return {
    ...createStoryboard(),
    productIds: ["p"],
    primaryImageUrl: "data:image/png;base64,AA==",
  };
}

test("phone-case template shares each next start image as the previous clip's end", () => {
  const draft = { ...selected(), ...applyStoryboardTemplate(selected(), "phone-case") };
  const images = ["AA==", "AQ==", "Ag=="].map((value) => `data:image/png;base64,${value}`);
  draft.frames = draft.frames.map((frame, index) => ({ ...frame, startImageUrl: images[index] }));
  const finalImage = "data:image/png;base64,Aw==";
  draft.frames[2].endImageUrl = finalImage;

  const board = buildStoryboard(draft, [product]);
  const [first, second, third] = board.frames;
  expect(first.videoStartImageUrl).toBe(images[0]);
  expect(first.videoEndImageUrl).toBe(second.videoStartImageUrl);
  expect(second.videoEndImageUrl).toBe(third.videoStartImageUrl);
  expect(third.videoEndImageUrl).toBe(finalImage);
  expect(first.endImagePrompt).toBeUndefined();
  expect(first.videoPrompt).toContain("Use the START FRAME of shot 2 as this shot's exact END FRAME");
  expect(storyboardText(board)).toContain("GAMBAR AKHIR: gunakan gambar awal Frame 2.");

  delete draft.frames[1].startImageUrl;
  draft.frameModeEnabled = false;
  const [combinedFirst, combinedSecond] = buildStoryboard(draft, [product]).frames;
  expect(combinedFirst.usesNextStartAsEnd).toBe(true);
  expect(combinedFirst.videoEndImageUrl).toBeUndefined();
  expect(combinedFirst.videoPrompt).toContain("use its labeled START FRAME and END FRAME");
  expect(combinedSecond.videoEndImageUrl).toBe(images[2]);
});

test("keyframe instructions stay compact while product JSON is included verbatim", () => {
  const draft = selected();
  draft.backgroundReference = {};
  draft.frames[1].visual = "Angle the product gently to the right.";
  draft.frames[1].keyframeMode = "start_end";
  draft.frames[1].endVisual = "Hold the slight side tilt.";
  const attributeJson = JSON.stringify({
    schema_version: "1.0",
    product_type: "Lamp",
    product_identity: { variant_name: "Blue" },
    category_specific_attributes: { unusual_fixture_detail: "Custom detail ".repeat(500) },
    specifications: { available_variants: ["Navy", "Beige"], dimensions: [30, 12, 10] },
  }, null, 2);
  const board = buildStoryboard(draft, [{ ...product, name: "Lamp", attributeJson }]);
  const frame = board.frames[1];
  for (const prompt of [frame.imagePrompt, frame.endImagePrompt!]) {
    expect(prompt).toContain("FRAME & REFERENCES\nStart frame: ");
    expect(prompt).toContain("Product:  (Please pay close attention to the product reference to prevent hallucinations)\nBackground: ");
    expect(prompt).toContain(`PRODUCT 1 ATTRIBUTES (JSON):\n${attributeJson}`);
    expect(prompt).toContain("Keep unsupported surfaces cropped or occluded");
    expect(prompt).not.toContain("BACKGROUND / FRAMING PRIORITY");
    expect(prompt).not.toContain("FRAME DIRECTION PRIORITY");
    expect(prompt.length - attributeJson.length).toBeLessThan(2400);
  }
  expect(frame.imagePrompt).toContain("Use panel FRAME 2");
  expect(board.products[0].attributeJson).toBe(attributeJson);
});

test("prompt edits survive backups, reach exports and expire when their generated source changes", () => {
  const draft = selected();
  draft.frames[0].keyframeMode = "start_end";
  draft.frames[0].endVisual = "Hold a steady front pose.";
  const original = buildStoryboard(draft, [product]);
  draft.primaryImageSignature = original.primarySignature;
  const first = original.frames[0];
  const texts = {
    primary: original.primaryPhotoPrompt,
    sheet: storyboardSheetPrompt(original),
    [`start-${first.id}`]: first.imagePrompt,
    [`end-${first.id}`]: first.endImagePrompt!,
    [`video-${first.id}`]: first.videoPrompt,
  };
  const promptEdits = Object.fromEntries(
    Object.entries(texts).map(([key, text]) => [
      key,
      {
        source: sourceSignature(text),
        text: `Edited ${key}`,
      },
    ]),
  );
  const restored = storyboardSchema.parse(
    JSON.parse(JSON.stringify({ ...draft, promptEdits })),
  );
  const edited = buildStoryboard(restored, [product]);
  expect(edited.primaryPhotoPrompt).toBe("Edited primary");
  expect(edited.primaryReady).toBe(false);
  expect(storyboardSheetPrompt(edited)).toBe("Edited sheet");
  expect(edited.frames[0].imagePrompt).toBe(`Edited start-${first.id}`);
  expect(edited.frames[0].endImagePrompt).toBe(`Edited end-${first.id}`);
  expect(edited.frames[0].videoPrompt).toBe(`Edited video-${first.id}`);
  for (const key of Object.keys(texts))
    expect(storyboardText(edited)).toContain(`Edited ${key}`);
  const changed = buildStoryboard({ ...restored, ratio: "1:1" }, [product]);
  expect(changed.primaryPhotoPrompt).not.toContain("Edited primary");
  expect(changed.frames[0].imagePrompt).not.toContain("Edited start-");
  expect(changed.frames[0].endImagePrompt).not.toContain("Edited end-");
  expect(changed.frames[0].videoPrompt).not.toContain("Edited video-");
  expect(storyboardSheetPrompt(changed)).not.toContain("Edited sheet");
});

test("held garment reveal opens with the lens cover and has four unchanged-hero styling looks", () => {
  const template = STORYBOARD_TEMPLATES.find(
    (item) => item.id === "hold-cover-multi-style",
  )!;
  const draft = storyboardSchema.parse({
    ...selected(),
    frames: template.frames.map((frame, index) => ({
      ...frame,
      id: `held-${index}`,
      startSource: "derived",
    })),
  });
  const restored = storyboardSchema.parse(JSON.parse(JSON.stringify(draft)));
  const board = buildStoryboard(restored, [product]);
  expect(board.totalSeconds).toBe(20);
  expect(board.frames).toHaveLength(5);
  expect(board.frames.map((frame) => frame.seconds)).toEqual([
    4, 4, 4, 4, 4,
  ]);
  expect(board.frames[0].imagePrompt).toContain("held, not worn or duplicated");
  expect(board.frames[0].imagePrompt).toContain("simple, everyday at-home clothes");
  expect(board.frames[0].imagePrompt).toContain("use a clip hanger at the waistband");
  expect(board.frames[0].imagePrompt).toContain("hang under gravity with natural folds");
  expect(board.frames[0].videoPrompt).toContain("Maintain the garment's visible one-handed support");
  expect(board.frames[0].endImagePrompt).toContain(
    "palm fully covers the lens",
  );
  expect(board.frames[0].videoPrompt).toContain("no clothing morph");
  expect(board.frames[0].videoPrompt).toContain("START FRAME");
  expect(board.frames[0].videoPrompt).toContain("KEYFRAME");
  expect(board.frames[0].imagePrompt).toContain("FULL-BODY SCALE LOCK");
  for (const frame of board.frames.slice(1)) {
    expect(frame.imagePrompt).not.toContain("simple, everyday at-home clothes");
    expect(frame.imagePrompt).toContain("Make this outfit visibly different from every other styled look");
    expect(frame.imagePrompt).toContain("HERO PRESENTATION PRIORITY");
    expect(frame.imagePrompt).toContain(
      "Never redesign, recolor or replace the hero product",
    );
    expect(frame.requiresStartImage).toBe(true);
    expect(frame.endImagePrompt).toBeUndefined();
  }
  const sheetPrompt = storyboardSheetPrompt(board);
  expect(sheetPrompt).toContain("held-versus-worn presentation");
  const openingPanel = sheetPrompt
    .split("FRAME 1 — Cover the Lens")[1]
    ?.split("FRAME 2 — Mix & Match 1")[0];
  expect(openingPanel).toContain("use a clip hanger at the waistband");
  expect(openingPanel).toContain("hang under gravity with natural folds");
  expect(openingPanel).toContain("simple, everyday at-home clothes");
  const custom = buildStoryboard(
    { ...draft, frames: [{ ...draft.frames[0], visual: "My custom outfit" }] },
    [product],
  );
  expect(custom.frames[0].imagePrompt).not.toContain(
    "HERO PRESENTATION PRIORITY",
  );
});

test("explicit photo selections survive storyboard backups and share product labels with the rear prompt", () => {
  const source = {
    ...product,
    photos: [
      { id: "rear", label: "Belakang", image: "data:image/png;base64,Qg==" },
    ],
  };
  const draft = selected();
  const shot = resolveStoryboardPrimaryShot(draft);
  draft.primaryShot = {
    ...shot,
    direction: {
      ...createStoryboardDirection(),
      productStyles: [
        {
          ...createProductPresentation("p"),
          referencePhotos: [
            { photoId: "primary", view: "front" },
            { photoId: "rear", view: "back" },
          ],
        },
      ],
    },
  };
  const rear = createStoryboardRearFrame(
    0,
    { productId: "p", photoId: "rear" },
    "full_body",
  );
  draft.frames = [rear];
  const board = buildStoryboard(
    storyboardSchema.parse(JSON.parse(JSON.stringify(draft))),
    [source],
  );
  const refs = storyboardDocumentOptions(board).references;
  expect(refs.map((ref) => [ref.src, ref.tag])).toEqual([
    [source.image, "PRODUCT 1 · FRONT VIEW"],
    [source.photos[0].image, "PRODUCT 1 · BACK VIEW"],
  ]);
  expect(board.frames[0].imagePrompt).toContain(
    "Use PRODUCT 1 · BACK VIEW as the authority",
  );
  expect(board.primaryPhotoPrompt).toContain("FRONT VIEW / BACK VIEW");
  expect(board.primaryPhotoPrompt).toContain("not additional units");
});

test("rear shots require an explicitly chosen existing photo and keep the waist-down crop", () => {
  const trousers = {
    ...product,
    photos: [
      { id: "rear", label: "Belakang", image: "data:image/png;base64,Qg==" },
      { id: "detail", label: "Detail", image: "data:image/png;base64,Qw==" },
    ],
  };
  const photo = storyboardRearPhotos([trousers]).find(
    (photo) => photo.reference.photoId === "rear",
  )!;
  const draft = selected();
  const rear = createStoryboardRearFrame(0, photo.reference, "waist_down");
  draft.frames = [{ ...rear, startSource: "derived" }];
  const restored = storyboardSchema.parse(JSON.parse(JSON.stringify(draft)));
  expect(restored.frames[0].rearReference).toEqual(photo.reference);
  const board = buildStoryboard(restored, [trousers]);
  expect(board.frames[0].startSource).toBe("derived");
  expect(board.frames[0].imagePrompt).toContain("REAR VIEW PRIORITY");
  expect(board.frames[0].imagePrompt).toContain("WAIST DOWN ONLY");
  expect(board.frames[0].videoPrompt).toContain(
    "do not animate a front-to-back turn",
  );
  expect(storyboardSheetPrompt(board)).toContain("PRODUCT 1 REAR REFERENCE 2");
  const refs = storyboardDocumentOptions(board).references;
  expect(refs).toHaveLength(2);
  expect(refs[1].src).toBe(trousers.photos[0].image);
  expect(refs[1].tag).toBe("PRODUCT 1 REAR REFERENCE 2");
  draft.frames = [rear, { ...rear, id: "second-rear" }];
  expect(
    storyboardDocumentOptions(buildStoryboard(draft, [trousers])).references,
  ).toHaveLength(2);
  draft.frames[0].rearReference = { productId: "p", photoId: "deleted" };
  expect(() => buildStoryboard(draft, [trousers])).toThrow(
    "pilih ulang foto referensi belakang",
  );
  draft.frames[0].rearReference = {
    productId: "not-selected",
    photoId: "rear",
  };
  expect(() => buildStoryboard(draft, [trousers])).toThrow(
    "pilih ulang foto referensi belakang",
  );
});

test("extra product photos alone never add rear shots or inflate the reference document", () => {
  const trousers = {
    ...product,
    photos: [
      { id: "rear", label: "Belakang", image: "data:image/png;base64,Qg==" },
    ],
  };
  const board = buildStoryboard(selected(), [trousers]);
  expect(board.frames[0].rearReference).toBeUndefined();
  expect(storyboardSheetPrompt(board)).not.toContain("REAR VIEW PRIORITY");
  expect(storyboardDocumentOptions(board).references).toHaveLength(1);
});

test("every video preset prioritizes visible product evidence over requested motion", () => {
  for (const preset of MOTION_PRESETS) {
    const draft = selected();
    draft.frames[0].motionPreset = preset.value;
    draft.frames[0].motion =
      "Rotate 180 degrees to reveal the hidden back and lining.";
    for (const dual of [false, true]) {
      draft.frames[0].keyframeMode = dual ? "start_end" : "start_only";
      draft.frames[0].endVisual = "Ending pose from the supplied image.";
      const prompt = buildStoryboard(draft, [product]).frames[0].videoPrompt!;
      expect(prompt).toContain(preset.instruction);
      expect(prompt).toContain("CONTINUITY & FIDELITY:");
      expect(prompt).toContain("no morphing");
    }
  }
});

test("manual motion has natural human ergonomics and presets avoid forced reveals", () => {
  const draft = selected();
  draft.frames[0].motionPreset = "";
  draft.frames[0].motion = "Zoom in on the blurred logo.";
  const prompt = buildStoryboard(draft, [product]).frames[0].videoPrompt!;
  expect(prompt).toContain("realistic human ergonomics");
  expect(prompt).toContain("Zoom in on the blurred logo.");
  expect(
    MOTION_PRESETS.find((preset) => preset.value === "orbit")!.instruction,
  ).toContain("keep the viewing angle fixed");
  expect(
    MOTION_PRESETS.find((preset) => preset.value === "tilt-down")!.instruction,
  ).toContain("Stop before hidden, unclear or cropped parts enter view");
  expect(
    MOTION_PRESETS.find((preset) => preset.value === "tilt-down")!.instruction,
  ).not.toContain("revealing the full silhouette");
  expect(
    MOTION_PRESETS.find((preset) => preset.value === "dolly-out")!.instruction,
  ).toContain("Do not complete cropped product parts");
});

test("all current template instructions are English and have source-bounded motion", () => {
  for (const template of STORYBOARD_TEMPLATES) {
    for (const frame of template.frames) {
      const instructions =
        frame.keyframeMode === "image_only"
          ? [frame.visual]
          : frame.keyframeMode === "start_only"
            ? [frame.visual, frame.motion]
            : [frame.visual, frame.motion, frame.endVisual];
      for (const text of instructions) {
        expect(text.trim().length).toBeGreaterThan(0);
        expect(text).not.toMatch(
          /\b(Tampilkan|Kamera telah|pencahayaan|pinggang|celana|berdiri|berantakan|menghadap|latar|bahan|perlahan)\b/i,
        );
      }
    }
  }
});

test("waist-down template crops every panel and video even when the master has full-body directions", () => {
  const draft = selected();
  draft.model = MODEL_PRESETS[0];
  draft.primaryShot!.direction = {
    ...createStoryboardDirection(),
    shotType: "full-length fashion lookbook photograph",
    pose: "relaxed full-body editorial pose",
  };
  const template = STORYBOARD_TEMPLATES.find(
    (item) => item.id === "pants-studio",
  )!;
  draft.frames = template.frames.map((frame) => ({
    ...frame,
    id: crypto.randomUUID(),
    startSource: "derived",
  }));
  const board = buildStoryboard(draft, [product]);
  expect(
    board.frames.every((frame) => frame.bodyFraming === "waist_down"),
  ).toBe(true);
  const sheet = storyboardSheetPrompt(board);
  expect(sheet.match(/CROP PRIORITY — WAIST DOWN ONLY/g)).toHaveLength(1);
  expect(sheet).not.toContain("FRAME DIRECTION PRIORITY");
  expect(sheet).toContain("The top edge must stay at or below the waistband");
  expect(sheet).not.toContain("Framing: full-length");
  for (const frame of board.frames) {
    for (const prompt of [
      frame.imagePrompt,
      frame.endImagePrompt!,
      frame.videoPrompt,
    ]) {
      expect(prompt).toContain("CROP PRIORITY — WAIST DOWN ONLY");
      expect(prompt).toContain("upper torso completely outside");
    }
  }
  const full = STORYBOARD_TEMPLATES.find(
    (item) => item.id === "pants-full-body",
  )!;
  draft.frames = full.frames.map((frame) => ({
    ...frame,
    id: crypto.randomUUID(),
    startSource: "derived",
  }));
  const fullBoard = buildStoryboard(draft, [product]);
  expect(fullBoard.frames[0].imagePrompt).toContain(
    "Show the referenced person from head to toe",
  );
  expect(fullBoard.frames.at(-1)!.imagePrompt).toContain(
    "Show the referenced person from head to toe",
  );
  expect(storyboardSheetPrompt(fullBoard)).not.toContain(
    "CROP PRIORITY — WAIST DOWN ONLY",
  );
});

test("glow-up has an explicit mismatched Indonesian before outfit and preserves catalogue clothes after", () => {
  const template = STORYBOARD_TEMPLATES.find((item) => item.id === "glow-up")!;
  const text = template.frames
    .map((frame) => [frame.visual, frame.motion, frame.endVisual].join("\n"))
    .join("\n");
  expect(text).toContain("everyday Indonesian at-home clothes");
  expect(text).toContain("clashing colors and no fashion coordination");
  expect(text).toContain("messy just-woke-up bedhead");
  expect(text).toContain(
    "Keep the before clothes and hairstyle unchanged throughout this clip",
  );
  expect(template.frames.every((frame) => frame.seconds === 6)).toBe(true);
  expect(template.frames[0]).not.toHaveProperty("lookPhase");
  expect(template.frames[1]).not.toHaveProperty("lookPhase");
  expect(template.frames[1].bodyFraming).toBeUndefined();
  expect(template.frames[2]).not.toHaveProperty("lookPhase");
  expect(template.frames[2].visual).toContain(
    "approved selected-product outfit",
  );
  expect(text).not.toMatch(
    /random dance|torn clothes|dirty clothes|lighting change/i,
  );
});

test("before wardrobe exceptions reach stills and the sheet without weakening after product fidelity", () => {
  const draft = selected();
  const template = STORYBOARD_TEMPLATES.find((item) => item.id === "glow-up")!;
  draft.frames = template.frames.map((frame) => ({
    ...frame,
    id: crypto.randomUUID(),
    startSource: "derived",
  }));
  draft.frames[0].direction = createStoryboardDirection();
  draft.frames[0].startSource = "derived";
  const restored = storyboardSchema.parse(JSON.parse(JSON.stringify(draft)));
  const board = buildStoryboard(restored, [product]);
  const before = board.frames[0];
  expect(before.requiresStartImage).toBe(true);
  expect(before.videoStartImageUrl).toBeUndefined();
  expect(before.imagePrompt).toContain("WARDROBE EXCEPTION — BEFORE LOOK ONLY");
  expect(before.endImagePrompt).toContain(
    "generic, unbranded non-catalogue clothing",
  );
  expect(before.imagePrompt).not.toContain(
    "Keep person identity and product details as the PRIMARY",
  );
  expect(before.visualDirection).not.toContain("Quantity:");
  expect(before.visualDirection).toContain("mismatched casual clothing");
  expect(board.frames[2].imagePrompt).not.toContain("WARDROBE EXCEPTION");
  expect(board.frames[2].imagePrompt).toContain(
    "visual authority for product identity and details",
  );
  expect(storyboardSheetPrompt(board)).toContain("BEFORE / AFTER EXCEPTION");
  expect(board.frames[1].videoPrompt).toContain("until it covers the lens");
  expect(board.frames[1].videoPrompt).not.toContain(
    "Show the referenced person from head to toe",
  );
  expect(restored.frames[0]).not.toHaveProperty("lookPhase");
});

test("background references work externally or as optional embedded photos without leaking into other frames", () => {
  const draft = {
    ...selected(),
    primaryImageUrl: undefined,
    backgroundReference: {},
  };
  draft.primaryShot!.direction = {
    ...createStoryboardDirection(),
    lighting: "old studio lighting",
  };
  const primary = buildStoryboardPrimary(draft, [product]);
  expect(primary.primaryPhotoPrompt).toContain(
    "supplied BACKGROUND REFERENCE photo",
  );
  expect(primary.primaryPhotoPrompt).not.toContain(draft.settingPreset);
  expect(primary.primaryPhotoPrompt).not.toContain(draft.lightingPreset);
  expect(primary.primaryPhotoPrompt).not.toContain("old studio lighting");
  draft.frames[1].backgroundReference = {};
  draft.frames[1].startSource = "derived";
  const board = buildStoryboard(draft, [product]);
  expect(board.frames[1].imagePrompt).toContain(
    "supplied FRAME 2 BACKGROUND photo",
  );
  expect(board.frames[1].requiresStartImage).toBe(true);
  expect(board.frames[1].videoStartImageUrl).toBeUndefined();
  expect(board.frames[0].imagePrompt).not.toContain("FRAME 2 BACKGROUND");
  expect(storyboardSheetPrompt(board).split("FRAME 2 — Detail")[1]).toContain(
    "FRAME 2 BACKGROUND",
  );
  const archived = {
    ...draft,
    backgroundReference: { imageUrl: "data:image/png;base64,AQ==" },
    frames: draft.frames.map((frame) => ({
      ...frame,
      backgroundReference: frame.backgroundReference
        ? { imageUrl: "data:image/png;base64,Ag==" }
        : undefined,
    })),
  };
  const workspace = workspaceSchema.parse(
    JSON.parse(
      JSON.stringify({
        projectId: crypto.randomUUID(),
        products: [product],
        drafts: { "storyboard:draft.v1": archived },
      }),
    ),
  );
  const restored = storyboardSchema.parse(
    workspace.drafts["storyboard:draft.v1"],
  );
  const exported = JSON.parse(
    JSON.stringify(buildStoryboard(restored, [product])),
  );
  expect(exported.backgroundReference.imageUrl).toBe(
    archived.backgroundReference.imageUrl,
  );
  expect(exported.frames[1].backgroundReference.imageUrl).toBe(
    "data:image/png;base64,Ag==",
  );
  expect(buildStoryboardPrimary(archived, [product]).primarySignature).not.toBe(
    primary.primarySignature,
  );
  expect(
    storyboardSchema.safeParse({
      ...draft,
      backgroundReference: { imageUrl: "https://example.com/bg.png" },
    }).success,
  ).toBe(false);
});

test("master photo composition and prompt stay unchanged when clips are edited, reordered or replaced", () => {
  const draft = selected();
  const before = buildStoryboardPrimary(draft, [product]);
  draft.primaryImageSignature = before.primarySignature;
  draft.frames.reverse();
  draft.frames[0].motion = "Kamera bergerak ke kiri.";
  draft.frames[0].visual = "Close-up produk.";
  draft.frames[0].seconds = 12;
  draft.frames = [draft.frames[0]];
  const after = buildStoryboardPrimary(draft, [product]);
  expect(after.primaryPhotoPrompt).toBe(before.primaryPhotoPrompt);
  expect(after.primarySignature).toBe(before.primarySignature);
  expect(after.primaryReady).toBe(true);
  expect(buildStoryboard(draft, [product]).totalSeconds).toBe(12);
});

test("photo settings and source changes mark the uploaded master stale without removing it or clips", () => {
  const draft = selected();
  draft.primaryImageSignature = buildStoryboardPrimary(draft, [
    product,
  ]).primarySignature;
  for (const changed of [
    { ...draft, ratio: "16:9" as const },
    { ...draft, setting: "Lantai kayu." },
    { ...draft, lightingPreset: "Side light" },
    { ...draft, model: MODEL_PRESETS[0] },
    {
      ...draft,
      primaryShot: {
        ...draft.primaryShot!,
        visual: "Produk dilihat dari atas.",
      },
    },
  ]) {
    const result = buildStoryboardPrimary(changed, [product]);
    expect(result.primaryImageUrl).toBe(draft.primaryImageUrl);
    expect(result.primaryReady).toBe(false);
    expect(buildStoryboard(changed, [product]).frames).toHaveLength(
      draft.frames.length,
    );
  }
  expect(
    buildStoryboardPrimary(draft, [{ ...product, description: "Fakta baru" }])
      .primaryReady,
  ).toBe(false);
  expect(
    buildStoryboardPrimary(draft, [
      { ...product, image: "data:image/png;base64,AQ==" },
    ]).primaryReady,
  ).toBe(false);
  const changed = { ...draft, ratio: "16:9" as const };
  changed.primaryImageSignature = buildStoryboardPrimary(changed, [
    product,
  ]).primarySignature;
  expect(buildStoryboard(changed, [product]).frames).toHaveLength(
    draft.frames.length,
  );
});

test("new clip uploads never become the master photo and derived starts remain optional", () => {
  const draft = { ...selected(), primaryImageUrl: undefined };
  draft.frames[0].startImageUrl = "data:image/png;base64,AQ==";
  expect(
    buildStoryboardPrimary(draft, [product]).primaryImageUrl,
  ).toBeUndefined();
  expect(buildStoryboard(draft, [product]).primaryImageUrl).toBeUndefined();
  const approved = selected();
  approved.frames[0].startSource = "derived";
  approved.frames[0].startImageUrl = "data:image/png;base64,AQ==";
  approved.frames[1].startSource = "previous_end";
  const board = buildStoryboard(approved, [product]);
  expect(board.frames[0].requiresStartImage).toBe(true);
  expect(board.frames[0].videoStartImageUrl).toBe(
    approved.frames[0].startImageUrl,
  );
  expect(board.frames[1].requiresStartImage).toBe(false);
  expect(board.frames[1].videoStartImageUrl).toBe(
    approved.frames[0].startImageUrl,
  );
  expect(storyboardText(board)).toContain("PROMPT GAMBAR FRAME");
});

test("legacy visual settings snapshot into a separate primary shot and survive backup", () => {
  const draft = selected();
  delete draft.primaryShot;
  draft.frames[0].visual = "Komposisi lama.";
  const snapshot = {
    ...draft,
    primaryShot: resolveStoryboardPrimaryShot(draft),
  };
  snapshot.frames.reverse();
  const restored = storyboardSchema.parse(JSON.parse(JSON.stringify(snapshot)));
  expect(restored.primaryShot?.visual).toBe("Komposisi lama.");
  expect(
    buildStoryboardPrimary(restored, [product]).primaryPhotoPrompt,
  ).toContain("Komposisi lama.");
});

test("one approved scene reference survives reordering and portable backups without promoting other frames", () => {
  const draft = selected();
  draft.primaryImageUrl = "data:image/png;base64,AQ==";
  draft.frames[1].startImageUrl = "data:image/png;base64,Ag==";
  draft.frames.reverse();
  const workspace = workspaceSchema.parse(
    JSON.parse(
      JSON.stringify({
        projectId: crypto.randomUUID(),
        products: [product],
        drafts: { "storyboard:draft.v1": draft },
      }),
    ),
  );
  const restored = storyboardSchema.parse(
    workspace.drafts["storyboard:draft.v1"],
  );
  const board = buildStoryboard(restored, [product]);
  expect(board.primaryImageUrl).toBe(draft.primaryImageUrl);
  expect(storyboardDocumentOptions(board).references).toEqual([
    expect.objectContaining({ tag: "PRODUCT 1" }),
  ]);
  expect(
    storyboardDocumentOptions(board).references.some(
      (reference) => reference.src === draft.primaryImageUrl,
    ),
  ).toBe(false);
  expect(board.frames[0].imagePrompt).toContain("PRIMARY SCENE REFERENCE");
  expect(board.frames[0].imagePrompt).not.toContain("MASTER PHOTO");
  expect(JSON.parse(JSON.stringify(board)).frames[1].startImageUrl).toBe(
    "data:image/png;base64,Ag==",
  );
  expect(
    storyboardSchema.safeParse({
      ...draft,
      primaryImageUrl: "https://example.com/scene.jpg",
    }).success,
  ).toBe(false);
});

test("master photo is independent of unfinished clips and video prompts do not require its uploaded result", () => {
  const draft = { ...selected(), primaryImageUrl: undefined };
  draft.frames[0].title = "";
  draft.frames[0].motion = "";
  draft.frames[0].motionPreset = "";
  const primary = buildStoryboardPrimary(draft, [product]);
  expect(primary.primaryPhotoPrompt).toContain("Prefer a clear front view");
  expect(primary.primaryPhotoPrompt).toContain(product.description);
  expect(primary.primaryPhotoPrompt).not.toContain("Motion:");
  expect(() => buildStoryboard(draft, [product])).toThrow(
    "Lengkapi judul dan gerakan",
  );
  const valid = selected();
  const after = buildStoryboard(valid, [product]);
  for (const frame of after.frames) {
    expect(frame.videoStartImageUrl).toBeUndefined();
    expect(frame.requiresStartImage).toBe(true);
    expect(frame.imagePrompt).toContain(
      "visual authority for product identity and details",
    );
    expect(frame.imagePrompt).not.toContain("Shared setting:");
    expect(frame.videoPrompt!.length).toBeLessThan(
      primary.primaryPhotoPrompt.length,
    );
  }
});

test("legacy first-frame uploads remain the primary scene reference", () => {
  const draft = { ...selected(), primaryImageUrl: undefined };
  delete draft.primaryShot;
  draft.frames[0].startImageUrl = "data:image/png;base64,AQ==";
  draft.frames[1].startImageUrl = "data:image/png;base64,Ag==";
  expect(buildStoryboard(draft, [product]).primaryImageUrl).toBe(
    draft.frames[0].startImageUrl,
  );
});

test("each storyboard image and video prompt addresses one frame in the current manual order", () => {
  const draft = selected();
  draft.frames.reverse();
  draft.frames[0].seconds = 8;
  const board = buildStoryboard(draft, [product]);
  expect(board.frames[0].title).toBe("Penutup");
  expect(board.frames[0].imagePrompt).toContain(
    "FRAME COMPOSITION — Penutup",
  );
  expect(board.frames[0].imagePrompt).toContain("ONE standalone");
  expect(board.frames[0].videoPrompt).toContain("single 8-second shot");
  expect(board.totalSeconds).toBe(20);
  expect(board.frames[1].imagePrompt).toContain("PRIMARY SCENE REFERENCE");
  expect(board.frames[1].imagePrompt).not.toContain("previous generated frame");
  expect(storyboardText(board)).toContain("PROMPT VIDEO (8 DETIK)");
});

test("storyboards read current product metadata and embed local photo references", () => {
  const draft = selected();
  const board = buildStoryboard(draft, [
    {
      ...product,
      description: "Detail baru",
      attributeJson: '{"color":"green"}',
    },
  ]);
  expect(board.primaryPhotoPrompt).toContain("Detail baru");
  expect(board.primaryPhotoPrompt).toContain('"color":"green"');
  expect(board.primaryPhotoPrompt).not.toContain('"color":"blue"');
  expect(board.products[0].references[0].src).toBe(product.image);
  expect(board.primaryPhotoPrompt).toContain("Jahitan kontras");
});

test("storyboard reference document labels match prompt product numbers and use each primary photo", () => {
  const second = {
    ...product,
    id: "second",
    name: "Produk kedua",
    image: "data:image/png;base64,AQ==",
  };
  const board = buildStoryboard(
    {
      ...selected(),
      productIds: [second.id, product.id],
      model: MODEL_PRESETS[1],
    },
    [product, second],
  );
  const document = storyboardDocumentOptions(board);
  expect(document.model?.characterId).toBe("tori");
  expect(
    document.references.map((reference) => [reference.tag, reference.src]),
  ).toEqual([
    ["PRODUCT 1", second.image],
    ["PRODUCT 2", product.image],
  ]);
  expect(board.primaryPhotoPrompt).toContain("PRODUCT 1: Produk kedua");
});

test("missing, archived and photoless sources prevent incomplete generation", () => {
  expect(() => buildStoryboard(selected(), [])).toThrow("tidak tersedia");
  expect(() =>
    buildStoryboard(selected(), [{ ...product, status: "ARCHIVED" }]),
  ).toThrow("diarsipkan");
  expect(() =>
    buildStoryboard(selected(), [{ ...product, image: "" }]),
  ).toThrow("Foto");
});

test("model-free mode has no identity reference; body reference mode preserves one person", () => {
  const draft = selected();
  draft.model.imageUrl = "/models/pria.png";
  const none = buildStoryboard(draft, [product]);
  expect(none.model.imageUrl).toBeNull();
  expect(none.primaryPhotoPrompt).toContain("without people");
  expect(none.primaryPhotoPrompt).not.toContain("Google Flow");
  const model = buildStoryboard({ ...draft, model: MODEL_PRESETS[1] }, [
    product,
  ]);
  expect(model.primaryPhotoPrompt).toContain(
    "All supplied views show the same person",
  );
  expect(model.primaryPhotoPrompt).not.toContain("CHARACTER — TORI");
  expect(model.primaryPhotoPrompt).not.toContain("Tori is a 25-year-old man");
  expect(model.model.imageUrl).toBe("/models/model-pria-tiga-sudut.png");
});

test("storyboard drafts round-trip and reject duplicate frame/product IDs and unsupported limits", () => {
  const draft = selected();
  expect(storyboardSchema.parse(JSON.parse(JSON.stringify(draft)))).toEqual(
    draft,
  );
  expect(
    storyboardSchema.safeParse({ ...draft, productIds: ["p", "p"] }).success,
  ).toBe(false);
  expect(
    storyboardSchema.safeParse({
      ...draft,
      frames: [draft.frames[0], draft.frames[0]],
    }).success,
  ).toBe(false);
  expect(storyboardSchema.safeParse({ ...draft, frames: [] }).success).toBe(
    false,
  );
  expect(
    storyboardSchema.safeParse({
      ...draft,
      model: { ...draft.model, imageUrl: "https://example.com/model.jpg" },
    }).success,
  ).toBe(false);
  draft.frames[0].seconds = 21;
  expect(storyboardSchema.safeParse(draft).success).toBe(false);
});

test("portable Lab backups validate the storyboard draft and retain its product references", () => {
  const workspace = {
    projectId: crypto.randomUUID(),
    products: [product],
    drafts: { "storyboard:draft.v1": selected() },
  };
  const restored = workspaceSchema.parse(JSON.parse(JSON.stringify(workspace)));
  expect(
    storyboardSchema.parse(restored.drafts["storyboard:draft.v1"]).productIds,
  ).toEqual([product.id]);
  expect(
    workspaceSchema.safeParse({
      ...workspace,
      drafts: { "storyboard:draft.v1": { version: 999 } },
    }).success,
  ).toBe(false);
});

test("restored model defaults use local body references and normalize old Flow labels", () => {
  const draft = createDefaultDraft();
  expect(draft.settings.modelPersona.imageUrl).toBe(MODEL_PRESETS[0].imageUrl);
  draft.settings.modelPersona.imageUrl = "/models/pria.png";
  delete draft.settings.modelPersona.characterId;
  expect(
    restoreDraftValue(draft, []).draft.settings.modelPersona.imageUrl,
  ).toBe(MODEL_PRESETS[1].imageUrl);
  expect(
    currentModel({
      ...MODEL_PRESETS[0],
      sourceType: "external",
      name: "Model dari Flow",
    }).name,
  ).toBe("Tanpa model");
});

test("motion preset instruction replaces raw motion text in video prompt; manual fallback when no preset", () => {
  const draft = selected();
  draft.frames[0].motionPreset = "dolly-in";
  draft.frames[0].motion = "";
  const board = buildStoryboard(draft, [product]);
  expect(board.frames[0].videoPrompt).toContain("dolly in");
  expect(board.frames[0].videoPrompt).not.toContain("Gerakan kamera perlahan");

  const manualDraft = selected();
  manualDraft.frames[0].motionPreset = "";
  manualDraft.frames[0].motion = "Kamera bergerak ke kiri.";
  const manual = buildStoryboard(manualDraft, [product]);
  expect(manual.frames[0].videoPrompt).toContain("Kamera bergerak ke kiri.");
});

test("focus product directive is injected when focusProductId is set with multiple products", () => {
  const second = {
    ...product,
    id: "second",
    name: "Celana hitam",
    image: "data:image/png;base64,AQ==",
  };
  const draft = {
    ...selected(),
    productIds: ["p", "second"],
  };
  draft.frames[0].focusProductId = "second";
  const board = buildStoryboard(draft, [product, second]);
  expect(board.frames[0].imagePrompt).toContain(
    "Focus primarily on PRODUCT 2 (Celana hitam)",
  );
});

test("focus directive is absent when only one product selected or focusProductId is null", () => {
  const draft = selected();
  draft.frames[0].focusProductId = null;
  const board = buildStoryboard(draft, [product]);
  expect(board.frames[0].imagePrompt).not.toContain("Focus primarily");
});

test("frame with only motionPreset and no motion text passes validation", () => {
  const draft = selected();
  draft.frames[0].motionPreset = "orbit";
  draft.frames[0].motion = "";
  expect(() => buildStoryboard(draft, [product])).not.toThrow();
});

test("dual keyframe mode generates start frame, end frame, and interpolation video prompt", () => {
  const draft = selected();
  draft.settingPreset = "minimalist stone architecture studio";
  draft.lightingPreset = "warm golden hour sunlight";
  draft.frames[0].keyframeMode = "start_end";
  draft.frames[0].visual = "Model berdiri tegak tampak depan.";
  draft.frames[0].endVisual = "Model berputar 180 derajat tampak belakang.";
  draft.frames[0].motionPreset = "orbit";

  const board = buildStoryboard(draft, [product]);
  expect(board.frames[0].imagePrompt).toContain("START FRAME");
  expect(board.frames[0].imagePrompt).toContain(
    "Model berdiri tegak tampak depan.",
  );
  expect(board.primaryPhotoPrompt).toContain("minimalist stone architecture");
  expect(board.primaryPhotoPrompt).toContain("warm golden hour sunlight");

  expect(board.frames[0].endImagePrompt).toBeDefined();
  expect(board.frames[0].endImagePrompt).toContain("END FRAME");
  expect(board.frames[0].endImagePrompt).toContain(
    "Model berputar 180 derajat tampak belakang.",
  );

  expect(board.frames[0].videoPrompt).toContain(
    "between the supplied START FRAME and END FRAME",
  );
  expect(board.frames[0].videoPrompt).toContain("Interpolate smoothly");

  const text = storyboardText(board);
  expect(text).toContain("PROMPT ACUAN VISUAL ADEGAN");
  expect(text).toContain("PROMPT GAMBAR AKHIR (END FRAME)");
  expect(text).toContain("PROMPT VIDEO INTERPOLASI");
});

test("storyboard sheet follows manual order and extracts one standalone frame with original references", () => {
  const draft = selected();
  draft.frames.reverse();
  draft.sheetImageUrl = "data:image/png;base64,AQ==";
  const board = buildStoryboard(draft, [product]);
  const prompt = storyboardSheetPrompt(board);
  expect(prompt).toContain("exactly 3 numbered panels");
  expect(prompt.indexOf("FRAME 1 — Penutup")).toBeLessThan(
    prompt.indexOf("FRAME 2 — Detail"),
  );
  expect(board.frames[1].imagePrompt).toContain("Use panel FRAME 2");
  expect(board.frames[1].imagePrompt).toContain("full-resolution");
  expect(board.frames[1].videoPrompt).not.toContain("Visual goal");
  expect(board.frames[1].videoPrompt).not.toContain("following shot");
  expect(storyboardText(board)).toContain(prompt);
});

test("legacy master reuse never replaces individual shot briefs in the storyboard sheet", () => {
  const draft = selected();
  // Earlier drafts used the master for all video starts, despite distinct visual goals.
  draft.frames.forEach((frame) => {
    frame.startSource = "derived";
  });
  draft.frames[0].visual = "Full outfit, eye-level view.";
  draft.frames[1].visual = "Close-up of the visible cuff and stitching.";
  draft.frames[2].visual = "Medium shot, relaxed closing pose.";
  const prompt = storyboardSheetPrompt(buildStoryboard(draft, [product]));
  for (const [index, frame] of draft.frames.entries()) {
    const panel = prompt
      .split(`FRAME ${index + 1} — ${frame.title}`)[1]
      .split(/FRAME \d+ —/)[0];
    expect(panel).toContain(`Starting composition: ${frame.visual}`);
  }
  expect(prompt).not.toContain("MASTER PHOTO");
  expect(prompt).toContain("Follow each shot brief's framing");
  delete draft.frames[1].startSource;
  expect(storyboardSheetPrompt(buildStoryboard(draft, [product]))).toContain(
    draft.frames[1].visual,
  );
  draft.frames[1].visual = " ";
  expect(() => buildStoryboard(draft, [product])).toThrow(
    "isi komposisi gambar awal",
  );
});

test("every stock sequence inherits the master background without automatic studio, blur or lighting directions", () => {
  for (const template of STORYBOARD_TEMPLATES) {
    const draft = selected();
    draft.frames = template.frames.map((frame) => ({
      ...frame,
      id: crypto.randomUUID(),
      startSource: "derived",
    }));
    // Opening per-frame visual controls must not introduce background blur by default.
    draft.frames[0].direction = createStoryboardDirection();
    const board = buildStoryboard(draft, [product]);
    for (const frame of board.frames) {
      for (const prompt of [frame.imagePrompt, frame.endImagePrompt].filter(
        (value): value is string => Boolean(value),
      )) {
        expect(prompt).toContain(frame.backgroundOverride
          ? "EXPLICIT BACKGROUND OVERRIDE — THIS FRAME ONLY"
          : "BACKGROUND LOCK — THIS FRAME");
        expect(prompt).not.toMatch(
          /backdrop studio|di studio|Latar blur|pencahayaan studio|background softly separated/i,
        );
        expect(prompt).not.toContain(draft.settingPreset);
      }
      if (frame.keyframeMode === "image_only") continue;
      expect(frame.videoPrompt).toContain(
        "environment of the approved START FRAME within the selected shot framing",
      );
      expect(frame.videoPrompt).not.toContain("revealing the full environment");
    }
    expect(storyboardSheetPrompt(board)).toContain(
      "BACKGROUND — ALL PANELS: Keep the established scene environment",
    );
    expect(storyboardSheetPrompt(board)).not.toContain("MASTER PHOTO");
  }
});

test("the storyboard sheet states the shared background rule once and only lists explicit panel exceptions", () => {
  const draft = selected();
  draft.frames.forEach((frame) => {
    frame.direction = createStoryboardDirection();
  });
  draft.frames[1].backgroundOverride = "Red brick wall.";
  const prompt = storyboardSheetPrompt(buildStoryboard(draft, [product]));
  expect(prompt.match(/BACKGROUND — ALL PANELS/g)).toHaveLength(1);
  expect(prompt).not.toContain("BACKGROUND LOCK — THIS FRAME");
  const panels = prompt.slice(prompt.indexOf("FRAME 1 —"));
  expect(panels.match(/background/gi)).toHaveLength(1);
  expect(panels).toContain("Background override: Red brick wall.");
  expect(panels).not.toContain("inherit background focus");
  expect(panels).not.toContain("environmental geometry");
});

test("a background override affects only its own frame, requires its own still and survives backup", () => {
  const draft = selected();
  const primary = buildStoryboardPrimary(draft, [product]);
  draft.frames[1].backgroundOverride =
    "Red brick wall; preserve all other scene details.";
  draft.frames[1].startSource = "derived";
  draft.frames[1].keyframeMode = "start_end";
  draft.frames[1].endVisual = "Produk tetap diam.";
  const restored = storyboardSchema.parse(JSON.parse(JSON.stringify(draft)));
  const board = buildStoryboard(restored, [product]);
  const [first, changed, last] = board.frames;
  expect(first.imagePrompt).not.toContain("Red brick wall");
  expect(last.imagePrompt).not.toContain("Red brick wall");
  expect(changed.imagePrompt).toContain(
    "EXPLICIT BACKGROUND OVERRIDE — THIS FRAME ONLY: Red brick wall",
  );
  expect(changed.endImagePrompt).toContain("Red brick wall");
  expect(changed.requiresStartImage).toBe(true);
  expect(changed.videoStartImageUrl).toBeUndefined();
  expect(changed.videoPrompt).not.toContain("Red brick wall");
  expect(board.primarySignature).toBe(primary.primarySignature);
  const sheet = storyboardSheetPrompt(board);
  expect(
    sheet.split("FRAME 2 — Detail")[1].split("FRAME 3 — Penutup")[0],
  ).toContain("Red brick wall");
  expect(
    sheet.split("FRAME 1 — Pembuka")[1].split("FRAME 2 — Detail")[0],
  ).not.toContain("Red brick wall");
});

test("stock background text in saved frames is neutralized without rewriting custom briefs", () => {
  const draft = selected();
  draft.frames[0].visual =
    "Shot dari pinggang ke bawah, model berdiri tegak menghadap kamera di studio dengan backdrop netral. Celana terlihat penuh dari pinggang hingga ujung kaki. Komposisi terpusat, tangan model di sisi tubuh atau memegang ujung saku dengan santai. Tidak ada pergerakan kaki.";
  const board = buildStoryboard(draft, [product]);
  expect(board.frames[0].imagePrompt).not.toContain("backdrop netral");
  expect(storyboardSheetPrompt(board)).not.toContain("backdrop netral");
  const custom = {
    ...draft.frames[0],
    visual: "My custom rooftop composition with a visible railing.",
  };
  expect(resolveStoryboardFrameBriefs(custom).visual).toBe(custom.visual);
  // A wrong generated sheet cannot override the master background during extraction.
  draft.sheetImageUrl = "data:image/png;base64,AQ==";
  expect(buildStoryboard(draft, [product]).frames[0].imagePrompt).toContain(
    "using the product photos and the in-crop background direction",
  );
});

test("default focus inherits the master; an explicitly selected frame focus changes optics only", () => {
  const draft = selected();
  draft.frames[0].direction = createStoryboardDirection();
  const normal = buildStoryboard(draft, [product]);
  expect(normal.frames[0].imagePrompt).not.toContain(
    "background softly separated",
  );
  expect(normal.frames[0].imagePrompt).toContain(
    "inherit background focus from the scene reference",
  );
  draft.frames[0].direction.depth = "shallow";
  const explicit = buildStoryboard(draft, [product]);
  expect(explicit.frames[0].imagePrompt).toContain(
    "explicitly requests shallow focus",
  );
  expect(explicit.frames[1].imagePrompt).not.toContain(
    "explicitly requests shallow focus",
  );
});

test("external generation needs no uploads or approvals and optional archives survive backups", () => {
  const draft = { ...selected(), primaryImageUrl: undefined };
  draft.frames[0].keyframeMode = "start_end";
  draft.frames[0].endVisual = "Pose akhir tetap tampak depan.";
  const board = buildStoryboard(draft, [product]);
  expect(board.sheetImageUrl).toBeUndefined();
  expect(
    board.frames.every(
      (frame) => !frame.videoStartImageUrl && !frame.endImageUrl,
    ),
  ).toBe(true);
  expect(storyboardSheetPrompt(board)).toContain("FRAME 1");
  expect(board.frames[0].imagePrompt).toContain("Use panel FRAME 1");
  expect(board.frames[0].endImagePrompt).toContain("END FRAME");
  expect(board.frames[0].videoPrompt).toContain("START FRAME and END FRAME");
  expect(storyboardDocumentOptions(board).references).toHaveLength(1);
  expect(storyboardText(board)).toContain(
    "Unggah ke Lab hanya jika ingin menyimpan arsip",
  );
  const archived = {
    ...draft,
    primaryImageUrl: "data:image/png;base64,AQ==",
    primaryImageSignature: "old-photo-settings",
    sheetImageUrl: "data:image/png;base64,Ag==",
    sheetApprovalSignature: "old-approval",
    frames: draft.frames.map((frame) => ({
      ...frame,
      startImageUrl: "data:image/png;base64,Aw==",
      imageApprovalSignature: "old-approval",
    })),
  };
  const workspace = workspaceSchema.parse(
    JSON.parse(
      JSON.stringify({
        projectId: crypto.randomUUID(),
        products: [product],
        drafts: { "storyboard:draft.v1": archived },
      }),
    ),
  );
  const restored = storyboardSchema.parse(
    workspace.drafts["storyboard:draft.v1"],
  );
  const restoredBoard = buildStoryboard(restored, [product]);
  expect(restoredBoard.primaryReady).toBe(false);
  expect(restoredBoard.frames[0].videoPrompt).toBe(board.frames[0].videoPrompt);
  expect(restoredBoard.frames[0].startImageUrl).toBe(
    archived.frames[0].startImageUrl,
  );
  expect(restoredBoard.sheetImageUrl).toBe(archived.sheetImageUrl);
});

test("explicit master reuse and legacy sources keep only the main product photo in references", () => {
  const draft = selected();
  draft.frames.forEach((frame) => {
    frame.startSource = "derived";
  });
  const photos = [
    { id: "front", image: product.image, label: "Depan" },
    { id: "back", image: "data:image/png;base64,AQ==", label: "Belakang" },
  ];
  const board = buildStoryboard(draft, [{ ...product, photos }]);
  expect(
    board.frames.every(
      (frame) => frame.videoStartImageUrl !== draft.primaryImageUrl,
    ),
  ).toBe(true);
  expect(
    board.frames.every(
      (frame) => frame.startSource === "derived",
    ),
  ).toBe(true);
  const refs = storyboardDocumentOptions(board).references;
  expect(refs.filter((ref) => ref.tag?.startsWith("PRODUCT"))).toEqual([
    expect.objectContaining({ src: product.image, tag: "PRODUCT 1" }),
  ]);
  expect(
    storyboardSchema.safeParse({
      ...draft,
      sheetImageUrl: "https://example.com/sheet.png",
    }).success,
  ).toBe(false);
});

test.each(["4:5", "9:16", "16:9", "1:1"] as const)(
  "background continuity stays inside the chosen crop for ratio %s",
  (ratio) => {
    const draft = selected();
    draft.ratio = ratio;
    draft.backgroundReference = {};
    draft.primaryShot = {
      ...resolveStoryboardPrimaryShot(draft),
      direction: {
        ...createStoryboardDirection(),
        shotType: "waist-to-feet product photograph",
      },
    };
    draft.frames[0] = {
      ...draft.frames[0],
      startSource: "derived",
      keyframeMode: "start_end",
      bodyFraming: "waist_down",
      endVisual: "Hold the same waist-down crop with a small weight shift.",
    };
    draft.frames[1].backgroundReference = {};
    draft.frames[1].backgroundOverride =
      "Keep the sofa, windows and wall shelves from the supplied photo.";
    const board = buildStoryboard(draft, [product]);
    const sheet = storyboardSheetPrompt(board);
    const stillPrompts = [
      board.primaryPhotoPrompt,
      sheet,
      ...board.frames
        .flatMap((frame) => [
          frame.imagePrompt,
          frame.endImagePrompt,
        ])
        .filter((value): value is string => Boolean(value)),
    ];
    for (const prompt of stillPrompts) {
      expect(prompt).toContain(
        prompt === sheet || prompt === board.primaryPhotoPrompt
          ? BACKGROUND_FRAMING_RULE
          : "The selected crop takes priority over pose and background coverage",
      );
      expect(prompt.toLowerCase()).toContain(`aspect ratio ${ratio}`);
      expect(prompt).not.toContain(
        "Background instructions have priority over composition",
      );
      expect(prompt).not.toContain(
        "Resolve the backdrop, floor, prop positions",
      );
    }
    for (const frame of board.frames) {
      if (frame.videoPrompt) {
        expect(frame.videoPrompt.toLowerCase()).toContain(`aspect ratio ${ratio}`);
        expect(frame.videoPrompt).toContain(
          "environment of the approved START FRAME within the selected shot framing",
        );
      }
    }
    expect(board.primaryPhotoPrompt).toContain(
      "whole background photo does not need to be visible",
    );
    expect(board.primaryPhotoPrompt).toContain(
      "Frame only from the waistband to the feet",
    );
    expect(board.frames[0].imagePrompt).toContain(
      "Keep off-frame objects out of view",
    );
    expect(board.frames[0].imagePrompt).toContain("WAIST DOWN ONLY");
    expect(board.frames[0].endImagePrompt).toContain("WAIST DOWN ONLY");
    expect(board.frames[0].videoPrompt).toContain(
      "Reduce or omit motion that would widen the crop",
    );
    expect(board.frames[1].imagePrompt).toContain(
      "supplied FRAME 2 BACKGROUND photo",
    );
    expect(board.frames[0].imagePrompt).not.toContain(
      "supplied FRAME 2 BACKGROUND photo",
    );
    expect(sheet).toContain("no panel has to show every wall, floor or object");
  },
);

test("a legacy Before setting cannot change an ordinary frame's wardrobe", () => {
  const draft = selected();
  const restored = storyboardSchema.parse({
    ...draft,
    frames: draft.frames.map((frame) => ({
      ...frame,
      title: "Awkward Before",
      lookPhase: "before",
    })),
  });
  for (const frame of restored.frames)
    expect(frame).not.toHaveProperty("lookPhase");
  const board = buildStoryboard(restored, [product]);
  expect(storyboardSheetPrompt(board)).not.toContain(
    "BEFORE / AFTER EXCEPTION",
  );
  for (const frame of board.frames) {
    expect(frame.imagePrompt).not.toContain("WARDROBE EXCEPTION");
    expect(frame.imagePrompt).toContain(
      "visual authority for product identity and details",
    );
    expect(frame.visualDirection).toContain("Quantity:");
  }
});

test("no template except glow-up and transform-multi-style contributes an Ugly wardrobe prompt", () => {
  for (const template of STORYBOARD_TEMPLATES.filter(
    (template) =>
      template.id !== "glow-up" && template.id !== "transform-multi-style",
  )) {
    const draft = selected();
    draft.frames = template.frames.map((frame) => ({
      ...frame,
      id: crypto.randomUUID(),
      startSource: "derived",
    }));
    const board = buildStoryboard(draft, [product]);
    expect(storyboardSheetPrompt(board)).not.toContain(
      "BEFORE / AFTER EXCEPTION",
    );
    for (const frame of board.frames) {
      expect(frame.imagePrompt).not.toContain("WARDROBE EXCEPTION");
      expect(frame.endImagePrompt ?? "").not.toContain("WARDROBE EXCEPTION");
    }
  }
});

test("transform-multi-style has a 6s dance opening and four 4s looks", () => {
  const template = STORYBOARD_TEMPLATES.find(
    (item) => item.id === "transform-multi-style",
  )!;
  expect(template).toBeDefined();
  expect(template.frames).toHaveLength(5);
  expect(
    template.frames.every((frame) => frame.keyframeMode === "start_only"),
  ).toBe(true);
  expect(template.frames[0].seconds).toBe(6);
  expect(template.frames[1].seconds).toBe(4);
  expect(template.frames[2].seconds).toBe(4);
  expect(template.frames[3].seconds).toBe(4);
  expect(template.frames[4].seconds).toBe(4);

  const draft = selected();
  draft.frames = template.frames.map((frame) => ({
    ...frame,
    id: crypto.randomUUID(),
    startSource: "derived",
  }));
  const board = buildStoryboard(draft, [product]);

  // Frame 1 has wardrobe exception for the natural unstyled before look (bare face, reading glasses, uncombed morning hair, plain solid shorts without batik)
  expect(board.frames[0].imagePrompt).toContain(
    "WARDROBE EXCEPTION — BEFORE LOOK ONLY",
  );
  expect(board.frames[0].imagePrompt).toContain(
    "reading glasses slightly crooked down the nose",
  );
  expect(board.frames[0].imagePrompt).toContain("NATURAL COMEDY HOOK");
  expect(board.frames[0].imagePrompt).toContain("no batik");
  expect(board.frames[0].imagePrompt).not.toContain("claw-clip");

  // The opening dances energetically; every look stays anchored for jump cuts.
  expect(board.frames[0].imagePrompt).toContain("already caught mid-dance");
  expect(board.frames[0].imagePrompt).toContain("head-to-sole height as a fraction of frame height");
  expect(board.frames[0].videoPrompt).toContain("CONTINUITY & FIDELITY:");
  expect(storyboardSheetPrompt(board)).toContain("FULL-BODY SCALE LOCK");
  expect(board.frames[0].videoPrompt).toContain(
    "Energetic playful TikTok dance",
  );
  expect(board.frames[0].videoPrompt).toContain(
    "throughout the clip",
  );
  expect(board.frames[0].videoPrompt).toContain("left-right step-touch");
  expect(board.frames[0].videoPrompt).toContain("no hip swaying");
  expect(board.frames[0].videoPrompt).toContain("no effeminate movements");
  expect(board.frames[0].videoPrompt).not.toContain("sleepy blink");
  for (const frame of board.frames.slice(1)) {
    expect(frame.videoPrompt).not.toContain("Energetic playful TikTok dance");
  }
  for (const frame of board.frames) {
    expect(frame.videoPrompt).toContain("mark");
  }

  // Frames 2, 3, 4, 5 preserve catalog product details and do not have wardrobe exception
  expect(board.frames.slice(1)).toHaveLength(4);
  expect(board.frames[1].imagePrompt).toContain("FIRST STYLING & GLOW UP");
  expect(board.frames[1].imagePrompt).toContain("The glasses are off");
  for (const frame of board.frames.slice(1)) {
    expect(frame.imagePrompt).not.toContain("WARDROBE EXCEPTION");
    expect(frame.imagePrompt).toContain("hero product");
    expect(frame.imagePrompt).toContain("Make this outfit visibly different from every other styled look");
  }

  // Storyboard sheet prompt includes before/after exception
  expect(storyboardSheetPrompt(board)).toContain("BEFORE / AFTER EXCEPTION");
});

test("flat lay defines five frames with an opening still, a video start image, and a video prompt each", () => {
  const template = STORYBOARD_TEMPLATES.find(
    (item) => item.id === "flat-lay-zoom",
  )!;
  const draft = selected();
  draft.frames = template.frames.map((frame) => ({
    ...frame,
    id: crypto.randomUUID(),
    startSource: "derived",
  }));
  const restored = storyboardSchema.parse(JSON.parse(JSON.stringify(draft)));
  const board = buildStoryboard(restored, [product]);
  expect(board.totalSeconds).toBe(20);
  expect(board.frames).toHaveLength(5);
  expect(storyboardSheetPrompt(board)).toContain("exactly 5 numbered panels");
  for (const [index, frame] of board.frames.entries()) {
    const look = index + 1;
    expect(frame.openingImage).toMatchObject({ title: `Tata Datar ${look}`, seconds: 1 });
    expect(frame.openingImagePrompt).toContain(`FLAT LAY PRESENTATION — LOOK ${look}`);
    expect(frame.openingImagePrompt).toContain("Top-down 90-degree overhead");
    expect(frame.title).toBe(`Mix & Match ${look}`);
    expect(frame.requiresStartImage).toBe(true);
    expect(frame.imagePrompt).toContain(`exact outfit from Tata Datar ${look}`);
    expect(frame.imagePrompt).toContain("HERO STYLING PRIORITY");
    expect(frame.imagePrompt).toContain("FULL-BODY SCALE LOCK");
    expect(frame.videoPrompt).toContain("single 3-second shot");
    expect(frame.videoPrompt).toContain("An attached overhead FLAT LAY image is an outfit reference only");
    expect(frame.videoPrompt).toContain("Begin exactly from this image.");
    expect(frame.endImagePrompt).toBeUndefined();
  }
  expect(storyboardText(board).match(/\(GAMBAR DIAM 1 DETIK\)/g)).toHaveLength(5);
  const first = board.frames[0];
  const edited = buildStoryboard({
    ...restored,
    promptEdits: {
      [`opening-${first.id}`]: {
        source: sourceSignature(first.openingImagePrompt!),
        text: "Edited flat lay prompt",
      },
    },
  }, [product]);
  expect(storyboardText(edited)).toContain("Edited flat lay prompt");
  expect(edited.frames[0].imagePrompt).toBe(first.imagePrompt);
});

test("global Step 1 settings and templateId automatically shape frame prompts unless overridden per frame", () => {
  const secondProduct: CuratedProduct = {
    ...product,
    id: "p2",
    name: "Celana chino",
  };
  const base = {
    ...selected(),
    productIds: ["p", "p2"],
    model: MODEL_PRESETS[0],
  };
  const applied = {
    ...base,
    ...applyStoryboardTemplate(base, "fashion-walk"),
  };
  applied.primaryShot = {
    ...applied.primaryShot!,
    focusProductId: "p2",
    direction: {
      ...applied.primaryShot!.direction!,
      style: "editorial",
      angle: "low",
      lens: "85mm",
      negative: "blurry edges",
      textMode: "english",
      textContent: "Fresh Fit",
      productStyles: [
        {
          ...createProductPresentation("p"),
          note: "Masukkan kemeja ke celana",
        },
      ],
    },
  };
  const restored = storyboardSchema.parse(JSON.parse(JSON.stringify(applied)));
  expect(restored.templateId).toBe("fashion-walk");

  const board = buildStoryboard(restored, [product, secondProduct]);
  expect(board.frames[0].imagePrompt).toContain("Photographic style: photorealistic product editorial");
  expect(board.frames[0].imagePrompt).toContain("modest low camera angle");
  expect(board.frames[0].imagePrompt).toContain("85mm");
  expect(board.frames[0].imagePrompt).toContain("blurry edges");
  expect(board.frames[0].imagePrompt).toContain('"Fresh Fit"');
  expect(board.frames[0].imagePrompt).toContain("Masukkan kemeja ke celana");
  expect(board.frames[0].imagePrompt).toContain("Focus primarily on PRODUCT 2 (Celana chino)");
  expect(board.frames[0].endImagePrompt).toContain("85mm");

  // Per-frame override changes only that frame while other frames continue inheriting Step 1.
  restored.frames[1].focusProductId = "p";
  restored.frames[1].direction = {
    ...restored.primaryShot!.direction!,
    lens: "35mm",
  };
  const overridden = buildStoryboard(restored, [product, secondProduct]);
  expect(overridden.frames[1].imagePrompt).toContain("35mm");
  expect(overridden.frames[1].imagePrompt).toContain("Focus primarily on PRODUCT 1 (Kemeja biru)");
  expect(overridden.frames[0].imagePrompt).toContain("85mm");
  expect(overridden.frames[0].imagePrompt).toContain("Focus primarily on PRODUCT 2 (Celana chino)");
});

test("background prompts always include visible room height and support per-frame height overrides", () => {
  const draft = {
    ...selected(),
    backgroundReference: { presetId: "panel-kayu" },
    roomHeight: "tall" as const,
  };
  const primaryTall = buildStoryboardPrimary(draft, [product]);
  expect(primaryTall.primaryPhotoPrompt).toContain("VISIBLE ROOM HEIGHT");
  expect(primaryTall.primaryPhotoPrompt).toContain("3.5–4.0 m");

  const compactDraft = { ...draft, roomHeight: "compact" as const };
  const primaryCompact = buildStoryboardPrimary(compactDraft, [product]);
  expect(primaryCompact.primaryPhotoPrompt).toContain("2.4 m");
  expect(primaryCompact.primarySignature).not.toBe(primaryTall.primarySignature);

  draft.frames[1].backgroundOverride = "Concrete loft wall.";
  draft.frames[1].roomHeight = "double_height";
  const board = buildStoryboard(
    storyboardSchema.parse(JSON.parse(JSON.stringify(draft))),
    [product],
  );
  expect(board.frames[0].imagePrompt).toContain("VISIBLE ROOM HEIGHT");
  expect(board.frames[0].imagePrompt).toContain("3.5–4.0 m");
  expect(board.frames[1].imagePrompt).toContain("4.5 m+");
  expect(storyboardSheetPrompt(board)).toContain("VISIBLE ROOM HEIGHT — ALL PANELS");
  expect(storyboardSheetPrompt(board)).toContain("3.5–4.0 m");
  expect(storyboardSheetPrompt(board).split("FRAME 2 — Detail")[1]).toContain("4.5 m+");
});

test("when frameModeEnabled is toggled off, video prompt requests reference observation of all attached reference photos", () => {
  const draft = selected();
  const enabledBoard = buildStoryboard(draft, [product]);
  expect(enabledBoard.frames[0].videoPrompt).toContain("designated keyframes and reference photos");
  expect(enabledBoard.frames[0].videoPrompt).toContain("START FRAME");

  const disabledDraft = { ...draft, frameModeEnabled: false };
  const disabledBoard = buildStoryboard(disabledDraft, [product]);
  expect(disabledBoard.frames[0].videoPrompt).toContain("all attached reference images");
  expect(disabledBoard.frames[0].videoPrompt).not.toContain("designated keyframes");
});

test("strict visual evidence and anti-hallucination rules are injected across all image and video prompts", () => {
  const draft = selected();
  draft.frames[0].keyframeMode = "start_end";
  draft.frames[0].endVisual = "Closing hold facing camera.";
  const board = buildStoryboard(draft, [product]);

  // Image prompts
  expect(board.primaryPhotoPrompt).toContain(STRICT_VISUAL_EVIDENCE_RULE);
  expect(board.primaryPhotoPrompt).toContain("STRICT VISUAL EVIDENCE & ZERO GUESSWORK");
  expect(board.primaryPhotoPrompt).toContain("Depict ONLY product features, colors, materials, seams, and details");
  expect(board.primaryPhotoPrompt).toContain("Do NOT extrapolate, guess, or assume unseen product geometry");
  expect(board.frames[0].imagePrompt).toContain("Keep unsupported surfaces cropped or occluded");
  expect(board.frames[0].endImagePrompt).toContain("Keep unsupported surfaces cropped or occluded");
  expect(storyboardSheetPrompt(board)).toContain(STRICT_VISUAL_EVIDENCE_RULE);

  // Video prompt
  expect(board.frames[0].videoPrompt).toContain("KEYFRAME TRANSITION:");
  expect(board.frames[0].videoPrompt).toContain("ACTION & MOTION:");
  expect(board.frames[0].videoPrompt).toContain("CONTINUITY & FIDELITY:");
  expect(board.frames[0].videoPrompt).toContain("realistic human ergonomics");
  expect(board.frames[0].videoPrompt).toContain("no morphing, teleporting, phantom limbs, or floating elements");
});

test("image and video prompts include English FRAME & REFERENCES block with product, background, and conditional model guidance", () => {
  const draft = selected();
  draft.frames[0].keyframeMode = "start_end";
  draft.frames[0].endVisual = "Stand still facing camera.";
  const boardWithoutModel = buildStoryboard(draft, [product]);
  const frameWithoutModel = boardWithoutModel.frames[0];

  // Video prompt without model
  expect(frameWithoutModel.videoPrompt).toContain("FRAME & REFERENCES");
  expect(frameWithoutModel.videoPrompt).toContain("Start frame:");
  expect(frameWithoutModel.videoPrompt).toContain("End frame:");
  expect(frameWithoutModel.videoPrompt).toContain("Product:");
  expect(frameWithoutModel.videoPrompt).toContain("(Please pay close attention to the product reference to prevent hallucinations)");
  expect(frameWithoutModel.videoPrompt).toContain("Background:");
  expect(frameWithoutModel.videoPrompt).not.toContain("Model:");

  // Image prompts without model
  expect(frameWithoutModel.imagePrompt).toContain("FRAME & REFERENCES");
  expect(frameWithoutModel.imagePrompt).toContain("Start frame:");
  expect(frameWithoutModel.imagePrompt).toContain("Product:");
  expect(frameWithoutModel.imagePrompt).toContain("Background:");
  expect(frameWithoutModel.imagePrompt).not.toContain("Model:");

  expect(frameWithoutModel.endImagePrompt).toContain("FRAME & REFERENCES");
  expect(frameWithoutModel.endImagePrompt).toContain("Start frame:");
  expect(frameWithoutModel.endImagePrompt).toContain("End frame:");
  expect(frameWithoutModel.endImagePrompt).toContain("Product:");
  expect(frameWithoutModel.endImagePrompt).toContain("Background:");
  expect(frameWithoutModel.endImagePrompt).not.toContain("Model:");

  // With model attached
  draft.model = EVA_MODEL;
  const boardWithModel = buildStoryboard(draft, [product]);
  const frameWithModel = boardWithModel.frames[0];

  expect(frameWithModel.videoPrompt).toContain("Model: (Preserve exact face and body proportions from the attached model reference image)");
  expect(frameWithModel.imagePrompt).toContain("Model: (Preserve exact face and body proportions from the attached model reference image)");
  expect(frameWithModel.endImagePrompt).toContain("Model: (Preserve exact face and body proportions from the attached model reference image)");
});

test("product JSON is retained in stills and video prompts", () => {
  const draft = selected();
  draft.frames[0].keyframeMode = "start_end";
  draft.frames[0].endVisual = "Stand still facing camera.";
  const detailedProduct: CuratedProduct = {
    ...product,
    attributeJson: JSON.stringify({
      product_type: "shirt",
      silhouette: "relaxed fit",
      collar: "mandarin collar",
      color: "sage green",
      fabric: "100% linen",
    }),
  };

  const board = buildStoryboard(draft, [detailedProduct]);
  const frame = board.frames[0];

  // Primary photo prompt
  expect(board.primaryPhotoPrompt).toContain("Product attributes (JSON specification):");
  expect(board.primaryPhotoPrompt).toContain('"collar":"mandarin collar"');

  // Start frame image prompt
  expect(frame.imagePrompt).toContain(`PRODUCT 1 ATTRIBUTES (JSON):\n${detailedProduct.attributeJson}`);
  expect(frame.imagePrompt).not.toContain("PRODUCT 1: Kemeja biru · Lokal");
  expect(frame.imagePrompt).not.toContain("Details: Katun tenun");

  // End frame image prompt
  expect(frame.endImagePrompt).toContain(`PRODUCT 1 ATTRIBUTES (JSON):\n${detailedProduct.attributeJson}`);
  expect(frame.endImagePrompt).not.toContain("PRODUCT 1: Kemeja biru · Lokal");

  // Video prompt
  expect(frame.videoPrompt).toContain("PRODUCT 1 ATTRIBUTES (JSON):");
  expect(frame.videoPrompt).toContain('"collar":"mandarin collar"');
  expect(frame.videoPrompt).toContain('"silhouette":"relaxed fit"');
  expect(frame.videoPrompt).not.toContain("PRODUCT 1: Kemeja biru · Lokal");
  expect(frame.videoPrompt).not.toContain("Details: Katun tenun");
});
