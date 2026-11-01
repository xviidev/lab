import { expect, test } from "vitest";
import {
  STORYBOARD_TEMPLATES,
  resolveStoryboardFrameBriefs,
} from "./storyboard-templates";
import {
  LEGACY_STORYBOARD_TEMPLATES,
  neutralTemplateText,
} from "./storyboard-legacy-templates";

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
