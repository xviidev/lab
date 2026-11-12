import { expect, test } from "vitest";
import { builtInMusic } from "@evetry/core/storyboard-music";
import {
  createStoryboard,
  createStoryboardDirection,
  createStoryboardProductStyle,
} from "@evetry/core/storyboard";
import {
  STORYBOARD_TEMPLATES,
  applyStoryboardTemplate,
  hasCustomizedStoryboardFrames,
  resolveStoryboardFrameBriefs,
  storyboardTemplateWardrobePrompt,
} from "./storyboard-templates";
import {
  LEGACY_STORYBOARD_TEMPLATES,
  neutralTemplateText,
} from "./storyboard-legacy-templates";

test("every Storyboard template has a matching Reel track with its intended duration", () => {
  expect(builtInMusic.map((track) => track.id)).toEqual(STORYBOARD_TEMPLATES.map((template) => template.id));
  for (const template of STORYBOARD_TEMPLATES) {
    const track = builtInMusic.find((item) => item.id === template.id)!;
    const clips = template.frames.flatMap((frame) => frame.openingImage
      ? [frame.openingImage.seconds, frame.seconds]
      : [frame.seconds]);
    const duration = clips.reduce((sum, seconds, index) => sum + seconds -
      (index ? Math.min(0.28, seconds / 2, clips[index - 1]! / 2) : 0), 0);
    expect(track.templateTitle).toBe(template.label);
    if ("source" in track) {
      // Keep the supplied audio intact even when its length differs by a few milliseconds.
      expect(Math.abs(track.duration - duration)).toBeLessThanOrEqual(0.05);
    } else {
      expect(track.duration).toBeCloseTo(duration);
    }
    expect(track.url).toMatch(/\.flac$/);
  }
});

test("old stock instructions and the previous neutralized variants resolve to English", () => {
  for (const legacy of LEGACY_STORYBOARD_TEMPLATES) {
    const current = STORYBOARD_TEMPLATES.find(
      (template) => template.id === legacy.id,
    )!;
    for (const [index, frame] of legacy.frames.entries()) {
      for (const neutralized of [false, true]) {
        const saved = {
          ...frame,
          title: neutralized ? neutralTemplateText(frame.title) : frame.title,
          visual: neutralized
            ? neutralTemplateText(frame.visual)
            : frame.visual,
          endVisual: neutralized
            ? neutralTemplateText(frame.endVisual)
            : frame.endVisual,
        };
        const resolved = resolveStoryboardFrameBriefs(saved);
        const isHoldTemplate = legacy.id === "hold-cover-multi-style";
        if (isHoldTemplate && index === 0) {
          expect(resolved.title).toBe("Hold the Hero Garment");
          expect(storyboardTemplateWardrobePrompt(resolved)).toContain("simple, everyday at-home clothes");
        } else {
          const replacement = current.frames[isHoldTemplate ? index - 1 : index];
          expect(resolved.title).toBe(replacement.title);
          expect(resolved.visual).toBe(replacement.visual);
          expect(resolved.endVisual).toBe(replacement.endVisual);
        }
        expect(saved.visual).toBe(
          neutralized ? neutralTemplateText(frame.visual) : frame.visual,
        );
      }
    }
  }
});

test("translation preserves independently edited stock fields and custom motion", () => {
  const legacy = LEGACY_STORYBOARD_TEMPLATES[0];
  const frame = legacy.frames[0];
  const saved = {
    ...frame,
    title: "Judul saya",
    motion: "Gerakan khusus saya",
  };
  const result = resolveStoryboardFrameBriefs(saved);
  expect(result.title).toBe(saved.title);
  expect(result.motion).toBe(saved.motion);
  const current = STORYBOARD_TEMPLATES.find((template) => template.id === legacy.id)!;
  expect(result.visual).toBe(current.frames[0].visual);
});

test("applying a global template updates Step 1 defaults while keeping product presentation and detects frame edits", () => {
  const productStyle = {
    ...createStoryboardProductStyle("p1"),
    note: "Lipat bagian lengan",
  };
  const base = createStoryboard();
  base.productIds = ["p1"];
  base.primaryShot = {
    visual: "Manual",
    focusProductId: "p1",
    direction: {
      ...createStoryboardDirection(),
      lighting: "warm light",
      textMode: "english",
      textContent: "New Drop",
      negative: "no logos",
      productStyles: [productStyle],
    },
  };
  expect(hasCustomizedStoryboardFrames(base)).toBe(false);

  const pantsPatch = applyStoryboardTemplate(base, "pants-studio");
  const pantsDraft = { ...base, ...pantsPatch };
  expect(pantsDraft.templateId).toBe("pants-studio");
  expect(pantsDraft.ratio).toBe("9:16");
  expect(pantsDraft.frames).toHaveLength(5);
  expect(pantsDraft.primaryShot?.direction?.hideFace).toBe(true);
  expect(pantsDraft.primaryShot?.direction?.shotType).toContain("waist to garment hem");
  expect(pantsDraft.primaryShot?.direction?.productStyles).toEqual([productStyle]);
  expect(pantsDraft.primaryShot?.direction?.lighting).toBe("warm light");
  expect(pantsDraft.primaryShot?.direction?.textContent).toBe("New Drop");
  expect(pantsDraft.primaryShot?.direction?.negative).toBe("no logos");
  expect(hasCustomizedStoryboardFrames(pantsDraft)).toBe(false);

  const editedDraft = {
    ...pantsDraft,
    frames: pantsDraft.frames.map((frame, index) =>
      index === 0 ? { ...frame, title: "Judul Diubah" } : frame,
    ),
  };
  expect(hasCustomizedStoryboardFrames(editedDraft)).toBe(true);

  const manualPatch = applyStoryboardTemplate(editedDraft, undefined);
  expect(manualPatch).toEqual({ templateId: undefined });
});

test("every global template pre-selects an available built-in background preset and room height", () => {
  const photos = [
    { id: "sudut-tirai", label: "Sudut dengan tirai", src: "/bg/sudut-tirai.png", roomHeight: "standard" as const },
    { id: "sudut-ruangan", label: "Sudut ruangan", src: "/bg/sudut-ruangan.png", roomHeight: "standard" as const },
    { id: "studio", label: "Studio", src: "/bg/studio.jpeg", roomHeight: "standard" as const },
    { id: "ruang-tamu", label: "Ruang tamu", src: "/bg/ruang-tamu.jpeg", roomHeight: "standard" as const },
    { id: "panel-kayu", label: "Panel kayu", src: "/bg/panel-kayu.jpg", roomHeight: "tall" as const },
    { id: "meja-case", label: "Meja minimalis", src: "/bg/meja-case.jpg", roomHeight: "standard" as const },
  ];
  const base = createStoryboard();
  for (const template of STORYBOARD_TEMPLATES) {
    expect(template.defaults.backgroundPresetId).toBeTruthy();
    const applied = applyStoryboardTemplate(base, template.id, photos);
    expect(applied.backgroundReference?.presetId).toBe(
      template.defaults.backgroundPresetId,
    );
    const matched = photos.find(
      (photo) => photo.id === applied.backgroundReference?.presetId,
    );
    expect(matched).toBeDefined();
    expect(applied.roomHeight).toBe(matched?.roomHeight);
  }
});
