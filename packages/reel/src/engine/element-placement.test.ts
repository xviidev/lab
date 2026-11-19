import { expect, test } from "vitest";
import { elementTemplates } from "./element-templates";
import { defaultImageElement, defaultShapeElement, defaultText, placeElement, elementClipDuration, resetOverlayPosition } from "./element-placement";
import { createReelProject } from "@evetry/core/reel-storage";
import { defaultReelTransform } from "@evetry/core/reel-document";

test("numbers show briefly while other elements retain their duration and remaining timeline limits", () => {
  const project = createReelProject(), number = elementTemplates.find(t => t.id === "number")!.create();
  const title = elementTemplates.find(t => t.id === "title")!.create();
  expect(elementClipDuration(project, number, 0)).toBe(1.4);
  project.tracks[1]!.clips = [{ id: "text", assetId: null, start: 0, duration: 8, in: 0, volume: 1,
    transform: { ...defaultReelTransform }, text: { value: "Text", fontSize: 20, color: "#ffffff", align: "center" } }];
  expect(elementClipDuration(project, number, 0)).toBe(1.4);
  expect(elementClipDuration(project, title, 0)).toBe(5);
  expect(elementClipDuration(project, number, 7.8)).toBeCloseTo(.2);
});

test("default template positions fit every supported frame and keep clear top and lower-third roles", () => {
  for (const frame of [{ width: 1080, height: 1920 }, { width: 1080, height: 1080 }, { width: 1920, height: 1080 }, { width: 1080, height: 1350 }, { width: 320, height: 180 }]) {
    for (const template of elementTemplates) {
      const element = template.create(), t = placeElement(frame, element);
      expect(Math.abs(t.x) + element.width * t.scale / 2).toBeLessThan(frame.width / 2);
      expect(Math.abs(t.y) + element.height * t.scale / 2).toBeLessThan(frame.height / 2);
      if (template.id === "number") { expect(t.x).toBe(0); expect(t.y).toBe(0); expect(element.width * t.scale).toBeCloseTo(Math.min(frame.width, frame.height) * .32); }
      if (template.id === "evetry-logo" || template.id === "caseflip-logo") {
        expect(t.x).toBe(0);
        expect(element.width * t.scale).toBeLessThanOrEqual(frame.width * .19);
        if (template.id === "caseflip-logo") expect(t).toMatchObject({ y: -775 * (frame.height / 1920), opacity: .75 });
        else expect(frame.height / 2 + t.y - element.height * t.scale / 2)
          .toBeCloseTo(frame.height > frame.width ? frame.height * .15 : Math.min(frame.width, frame.height) * .06);
      }
      if (template.id === "title") { expect(t.x).toBe(0); expect(t.y).toBeGreaterThan(0); }
    }
    const evetry = elementTemplates.find(t => t.id === "evetry-logo")!.create();
    const caseflip = elementTemplates.find(t => t.id === "caseflip-logo")!.create();
    expect(caseflip.height * placeElement(frame, caseflip).scale).toBeGreaterThan(evetry.height * placeElement(frame, evetry).scale);
    const palette = elementTemplates[0]!.create(), b = placeElement(frame, palette);
    expect(b.x).toBe(0);
    expect(palette.width * b.scale).toBeLessThanOrEqual(frame.width * .42);
    expect(frame.height / 2 + b.y + palette.height * b.scale / 2).toBeCloseTo(frame.height * .72);
    expect(frame.width / 2 + b.x + palette.width * b.scale / 2).toBeLessThanOrEqual(frame.width * .8);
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
  expect(defaultText(frame)).toMatchObject({ text: { fontSize: 28, fontWeight: 400 }, transform: { x: 0, y: -320 } });
});

test("reset restores every overlay anchor while preserving edited scale, rotation and opacity", () => {
  const frame = { width: 1080, height: 1920 };
  const elements = [...elementTemplates.map(template => template.create()), defaultImageElement(frame, 600, 400), defaultShapeElement(frame, "star")];
  for (const element of elements) {
    const base = placeElement(frame, element);
    const transform = { ...base, x: 777, y: -888, scale: base.scale * 1.2, rotation: 35, opacity: .6 };
    const clip = { id: "test", assetId: null, start: 0, duration: 2, in: 0, volume: 1, element, transform };
    const reset = resetOverlayPosition(frame, clip);
    expect(reset).toMatchObject({ scale: transform.scale, rotation: 35, opacity: .6 });
    const anchor = placeElement(frame, element, "image", transform.scale);
    expect(reset.x).toBe(anchor.x); expect(reset.y).toBe(anchor.y);
    expect(clip.transform).toEqual(transform);
  }
  const text = { id: "text", assetId: null, start: 0, duration: 2, in: 0, volume: 1, ...defaultText(frame) };
  expect(resetOverlayPosition(frame, { ...text, transform: { ...text.transform, x: 500, y: 600 } })).toMatchObject({ x: 0, y: -frame.height / 6 });
});

test("unregistered compositions use the default fit and clip duration", () => {
  const project = createReelProject();
  const element = { ...elementTemplates[0]!.create(), templateId: "imported-layout", width: 400, height: 200 };
  const transform = placeElement(project, element);
  expect(transform).toEqual({
    ...defaultReelTransform, scale: Math.min(project.width * 0.5 / 400, project.height * 0.4 / 200),
  });
  expect(elementClipDuration(project, element, 0)).toBe(5);
});
