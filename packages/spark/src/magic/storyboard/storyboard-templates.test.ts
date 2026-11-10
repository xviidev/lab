import { expect, test } from "vitest";
import { builtInMusic } from "@evetry/core/storyboard-music";
import {
  STORYBOARD_TEMPLATES,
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
