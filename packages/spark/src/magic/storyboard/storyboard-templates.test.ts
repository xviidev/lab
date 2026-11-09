import { expect, test } from "vitest";
import { builtInMusic } from "@evetry/core/storyboard-music";
import {
  STORYBOARD_TEMPLATES,
  resolveStoryboardFrameBriefs,
} from "./storyboard-templates";
import {
  LEGACY_STORYBOARD_TEMPLATES,
  neutralTemplateText,
} from "./storyboard-legacy-templates";

test("every Storyboard template has a matching Reel track with its intended duration", () => {
  expect(builtInMusic.map((track) => track.id)).toEqual(STORYBOARD_TEMPLATES.map((template) => template.id));
  for (const template of STORYBOARD_TEMPLATES) {
    const track = builtInMusic.find((item) => item.id === template.id)!;
    const duration = template.frames.reduce((sum, frame, index) => sum + frame.seconds -
      (index ? Math.min(0.28, frame.seconds / 2, template.frames[index - 1]!.seconds / 2) : 0), 0);
    expect(track.templateTitle).toBe(template.label);
    if ("source" in track) {
      expect(track.duration).toBe(track.id === "hold-cover-multi-style" ? 22.4 : 22);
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
        expect(resolved.title).toBe(current.frames[index].title);
        expect(resolved.visual).toBe(current.frames[index].visual);
        expect(resolved.endVisual).toBe(current.frames[index].endVisual);
        expect(saved.visual).toBe(
          neutralized ? neutralTemplateText(frame.visual) : frame.visual,
        );
      }
    }
  }
});

test("translation preserves independently edited stock fields and custom motion", () => {
  const frame = LEGACY_STORYBOARD_TEMPLATES[0].frames[0];
  const saved = {
    ...frame,
    title: "Judul saya",
    motion: "Gerakan khusus saya",
  };
  const result = resolveStoryboardFrameBriefs(saved);
  expect(result.title).toBe(saved.title);
  expect(result.motion).toBe(saved.motion);
  expect(result.visual).toBe(STORYBOARD_TEMPLATES[0].frames[0].visual);
});
