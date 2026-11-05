import { expect, test } from "vitest";
import { elementTemplates } from "./element-templates";
import { defaultImageElement, defaultShapeElement, defaultText, placeElement, elementClipDuration } from "./element-placement";
import { createReelProject } from "@evetry/core/reel-storage";
import { defaultReelTransform } from "@evetry/core/reel-document";

test("numbers show briefly while other elements retain their duration and remaining timeline limits", () => {
  const project = createReelProject(), number = elementTemplates.find(t => t.id === "number")!.create();
  const title = elementTemplates.find(t => t.id === "title")!.create();
  expect(elementClipDuration(project, number, 0)).toBe(1);
  project.tracks[1]!.clips = [{ id: "text", assetId: null, start: 0, duration: 8, in: 0, volume: 1,
    transform: { ...defaultReelTransform }, text: { value: "Text", fontSize: 20, color: "#ffffff", align: "center" } }];
  expect(elementClipDuration(project, number, 0)).toBe(1);
  expect(elementClipDuration(project, title, 0)).toBe(5);
  expect(elementClipDuration(project, number, 7.8)).toBeCloseTo(.2);
});

test("default template positions fit every supported frame and keep clear corner/lower-third roles", () => {
  for (const frame of [{ width: 1080, height: 1920 }, { width: 1080, height: 1080 }, { width: 1920, height: 1080 }, { width: 1080, height: 1350 }, { width: 320, height: 180 }]) {
    for (const template of elementTemplates) {
      const element = template.create(), t = placeElement(frame, element);
      expect(Math.abs(t.x) + element.width * t.scale / 2).toBeLessThan(frame.width / 2);
      expect(Math.abs(t.y) + element.height * t.scale / 2).toBeLessThan(frame.height / 2);
      if (template.id === "number") { expect(t.x).toBe(0); expect(t.y).toBe(0); }
      if (template.id === "evetry-logo") { expect(t.x).toBeGreaterThan(0); expect(t.y).toBeLessThan(0); }
      if (["title", "fashion-palette"].includes(template.id)) { expect(t.x).toBe(0); expect(t.y).toBeGreaterThan(0); }
    }
    const title = elementTemplates[2]!.create(), palette = elementTemplates[0]!.create();
    const a = placeElement(frame, title), b = placeElement(frame, palette);
    expect(a.y + title.height * a.scale / 2).toBeLessThan(b.y - palette.height * b.scale / 2);
  }
});
test("shapes, images, icons and text get proportional geometry without altering existing values", () => {
  const frame = { width: 1080, height: 1920 };
  const image = defaultImageElement(frame, 4000, 2000);
  expect(image.width / image.height).toBe(2);
  expect(placeElement(frame, image)).toMatchObject({ x: 0, y: 0 });
  const icon = defaultImageElement(frame, 24, 24, true);
  expect(placeElement(frame, icon, "icon").x).toBeGreaterThan(0);
  for (const shape of ["rectangle", "ellipse", "triangle", "star", "arrow"] as const) {
    const element = defaultShapeElement(frame, shape);
    expect(element.width).toBeLessThan(frame.width / 2); expect(element.height).toBeLessThan(frame.height / 2);
    expect(placeElement(frame, element)).toMatchObject({ x: 0, y: 0, scale: 1 });
  }
  expect(defaultText(frame).transform.y).toBeGreaterThan(0);
});
