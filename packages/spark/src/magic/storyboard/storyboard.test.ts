import { expect, test } from "vitest";
import { createStoryboard, storyboardSchema } from "@evetry/core/storyboard";
import type { CuratedProduct } from "@evetry/core/types";
import { workspaceSchema } from "@evetry/core/workspaces";
import { buildStoryboard, storyboardText } from "./storyboard-engine";
import { MODEL_PRESETS, currentModel } from "../model-presets";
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
  return { ...createStoryboard(), productIds: ["p"] };
}

test("each storyboard image and video prompt addresses one frame in the current manual order", () => {
  const draft = selected();
  draft.frames.reverse();
  draft.frames[0].seconds = 8;
  const board = buildStoryboard(draft, [product]);
  expect(board.frames[0].title).toBe("Penutup");
  expect(board.frames[0].imagePrompt).toContain("CURRENT FRAME 1 — Penutup");
  expect(board.frames[0].imagePrompt).toContain("ONE standalone");
  expect(board.frames[0].videoPrompt).toContain("single 8-second shot");
  expect(board.totalSeconds).toBe(18);
  expect(board.frames[1].imagePrompt).toContain("previous generated frame");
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
  expect(board.frames[0].imagePrompt).toContain("Detail baru");
  expect(board.frames[0].imagePrompt).toContain('"color":"green"');
  expect(board.frames[0].imagePrompt).not.toContain('"color":"blue"');
  expect(board.products[0].references[0].src).toBe(product.image);
  expect(board.frames[0].imagePrompt).toContain("Jahitan kontras");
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
  expect(none.frames[0].imagePrompt).toContain("without people");
  expect(none.frames[0].imagePrompt).not.toContain("Google Flow");
  const model = buildStoryboard({ ...draft, model: MODEL_PRESETS[1] }, [
    product,
  ]);
  expect(model.frames[0].imagePrompt).toContain("one person, not three people");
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
