import { expect, test } from "vitest";
import { reelElementSchema } from "@evetry/core/reel-document";
import { elementTemplates, arrangePalette, nodeMotion } from "./element-templates";

test("all element templates are portable independent scenes, with strict versioned nodes", () => {
  for (const template of elementTemplates) {
    const scene = template.create(), other = template.create();
    expect(reelElementSchema.parse(JSON.parse(JSON.stringify(scene)))).toEqual(scene);
    expect(scene.nodes[0]!.id).not.toBe(other.nodes[0]!.id);
    expect(reelElementSchema.safeParse({ ...scene, version: 2 }).success).toBe(false);
    expect(reelElementSchema.safeParse({ ...scene, nodes: [scene.nodes[0], scene.nodes[0]] }).success).toBe(false);
    expect(reelElementSchema.safeParse({ ...scene, nodes: [{ ...scene.nodes[0], animation: { ...scene.nodes[0]!.animation, duration: -1 } }] }).success).toBe(false);
  }
});
test("fashion palette can change arrangement and size while retaining colors and independent edits", () => {
  const original = elementTemplates[0]!.create();
  original.nodes[2]!.fill = "#123456";
  const next = arrangePalette(original, 80, 16, true);
  expect(next.nodes.map(node => [node.x, node.y])).toEqual([[10, 10], [10, 106], [10, 202], [10, 298], [10, 394]]);
  expect(next.nodes[2]!.fill).toBe("#123456"); expect(next.width).toBe(100); expect(next.height).toBe(484);
  expect(original.width).toBe(600);
});
test("element motion depends only on media time and reaches its final pose", () => {
  const node = elementTemplates[3]!.create().nodes[0]!;
  expect(nodeMotion(node, 0)).toMatchObject({ opacity: 0, scale: 0.6 });
  expect(nodeMotion(node, 0.6)).toMatchObject({ opacity: 1, scale: 1, y: 0 });
  expect(nodeMotion(node, 1.35).y).toBeCloseTo(node.height * 0.06);
  expect(nodeMotion(node, 1.35)).toEqual(nodeMotion(node, 1.35));
  node.animation.delay = 2;
  expect(nodeMotion(node, 1).opacity).toBe(0);
});
test("number template is a plain white digit with no outline and a brief entrance", () => {
  const scene = elementTemplates.find(template => template.id === "number")!.create();
  expect(scene.nodes).toHaveLength(1);
  const [number] = scene.nodes;
  expect(number!.kind).toBe("text"); expect(number!.fill).toBe("#ffffff"); expect(number!.text).toBe("1");
  expect(number!.strokeWidth).toBe(0); expect(number!.animation.duration).toBe(.12);
  expect(nodeMotion(number!, 0)).toMatchObject({ opacity: 0, scale: 0.92 });
  expect(number!.fontSize).toBe(160);
  expect(nodeMotion(number!, 0.3)).toMatchObject({ opacity: 1, scale: 1, y: 0 });
});

 test("palette circles enter subtly in sequence and finish at their original geometry", () => {
  const palette = elementTemplates.find(template => template.id === "fashion-palette")!.create();
  palette.nodes.forEach((node, index) => {
    expect(node.animation).toMatchObject({ enter: "soft-pop", duration: .24, delay: index * .06, loop: "none" });
    expect(nodeMotion(node, 0).opacity).toBe(0);
    expect(nodeMotion(node, .6)).toMatchObject({ opacity: 1, scale: 1, y: 0 });
    expect(nodeMotion(node, .2)).toEqual(nodeMotion(node, .2));
  });
  expect(nodeMotion(palette.nodes[0]!, .2).opacity).toBeGreaterThan(nodeMotion(palette.nodes[3]!, .2).opacity);
});
