import { expect, test } from "vitest";
import { defaultReelTransform } from "@evetry/core/reel-document";
import { positionCaption, resizeCaption, wrapText } from "./text-layout";

test("resizing a caption scales its font, wrap width, stroke and padding by the same ratio", () => {
  const caption = { align: "center" as const, value: "Judul", color: "#ffffff", fontSize: 32, boxWidth: 840,
    strokeWidth: 2, background: { color: "#000000", opacity: 0.5, padding: 8 } };
  expect(resizeCaption(caption, 1.5)).toMatchObject({ fontSize: 48, boxWidth: 1260, strokeWidth: 3,
    background: { ...caption.background, padding: 12 } });
  const limited = resizeCaption(caption, 100);
  expect(limited.boxWidth).toBe(10000);
  expect(limited.fontSize / caption.fontSize).toBeCloseTo(limited.boxWidth! / caption.boxWidth);
  expect(resizeCaption({ ...caption, boxWidth: undefined }, 2).boxWidth).toBeUndefined();
});

test("wraps words while retaining paragraph breaks, blank lines and whole emoji", () => {
  const measure = (line: string) => [...line].length;
  expect(wrapText("dua kata\n\nabcdef", 3, measure)).toEqual(["dua", "kat", "a", "", "abc", "def"]);
  expect(wrapText("a👩‍🚀b", 1, measure)).toEqual(["a", "👩‍🚀", "b"]);
  expect(wrapText("dua  kata\n", undefined, measure)).toEqual(["dua  kata", ""]);
});

test("positions the painted bounds inside the vertical margin after rotation and scaling", () => {
  const placed = positionCaption({ width: 1080, height: 1920 }, { ...defaultReelTransform, scale: 2, rotation: 90 },
    { x: 50, y: 10, width: 100, height: 40 }, "Bawah");
  expect(placed.x).toBeCloseTo(20);
  expect(placed.y + 100 + 100).toBeCloseTo(1920 * 0.4);
});
