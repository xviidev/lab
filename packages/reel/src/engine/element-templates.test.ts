import { expect, test } from "vitest";
import { reelElementSchema } from "@evetry/core/reel-document";
import { elementTemplates, arrangePalette, nodeMotion, createElementNode, logoReveal } from "./element-templates";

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
  const node = createElementNode("logo", {
    animation: { enter: "pop", duration: 0.6, delay: 0, loop: "float", period: 3 },
  });
  expect(nodeMotion(node, 0)).toMatchObject({ opacity: 0, scale: 0.6 });
  expect(nodeMotion(node, 0.6)).toMatchObject({ opacity: 1, scale: 1, y: 0 });
  expect(nodeMotion(node, 1.35).y).toBeCloseTo(node.height * 0.06);
  expect(nodeMotion(node, 1.35)).toEqual(nodeMotion(node, 1.35));
  node.animation.delay = 2;
  expect(nodeMotion(node, 1).opacity).toBe(0);
});
test("logo reveals its wordmark after the icon and returns to the same pose at the loop seam", () => {
  for (const id of ["evetry-logo", "caseflip-logo"] as const) {
    const node = elementTemplates.find(template => template.id === id)!.create().nodes[0]!;
    const { animation } = node;
    expect(animation).toMatchObject({ enter: "soft-pop", loop: "logo-reveal", period: 3.35 });
    expect(logoReveal(0, animation)).toEqual({ iconShift: 1, lean: 0, wordmark: 0 });
    expect(logoReveal(0.55, animation)).toEqual(logoReveal(0, animation));
    expect(logoReveal(0.7, animation)).toMatchObject({ wordmark: 0 });
    expect(logoReveal(0.7, animation).lean).toBeLessThan(0);
    expect(logoReveal(0.89, animation).wordmark).toBeGreaterThan(0);
    expect(logoReveal(1.05, animation)).toEqual({ iconShift: 0, lean: 0, wordmark: 1 });
    expect(logoReveal(2.98, animation)).toEqual(logoReveal(1.05, animation));
    expect(logoReveal(3.05, animation).wordmark).toBeLessThan(1);
    expect(logoReveal(3.25, animation).lean).toBeGreaterThan(0);
    expect(logoReveal(3.349, animation).iconShift).toBeCloseTo(1, 2);
    expect(logoReveal(3.35, animation)).toEqual(logoReveal(0, animation));
    expect(logoReveal(3.89, animation)).toEqual(logoReveal(0, animation));
    expect(logoReveal(4.4, animation)).toEqual(logoReveal(1.05, animation));
  }
});

test("trimmed logo clips complete the reveal and finish with the icon during the exit", () => {
  const node = elementTemplates.find(template => template.id === "evetry-logo")!.create().nodes[0]!;
  const { animation } = node;
  for (const clipDuration of [1.4, 3.25, 5, 7.9]) {
    const exitStart = clipDuration - animation.exitDuration!;
    const samples = Array.from({ length: 100 }, (_, i) => logoReveal(exitStart * i / 100, animation, clipDuration));
    expect(samples.some(({ wordmark }) => wordmark === 1)).toBe(true);
    expect(samples.at(-1)!.wordmark).toBe(0);
    expect(logoReveal(clipDuration - .05, animation, clipDuration)).toEqual(logoReveal(0, animation));
    expect(nodeMotion(node, clipDuration - .05, clipDuration).opacity).toBeLessThan(1);
  }
  expect(logoReveal(.4, animation, .8)).toEqual(logoReveal(0, animation));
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

test("palette rows stay centered as colors change, including scenes with extra text", () => {
  const original = elementTemplates[0]!.create();
  const title = createElementNode("text", { x: 0, y: 180, width: 800, height: 80 });
  for (const vertical of [false, true]) {
    for (const count of [1, 3, 5, 8]) {
      const nodes = Array.from({ length: count }, (_, i) => ({ ...original.nodes[i % 5]!, id: crypto.randomUUID() }));
      const scene = arrangePalette({ ...original, nodes: [...nodes, title] }, 80, 16, vertical);
      const swatches = scene.nodes.filter(node => node.kind === "shape");
      const left = Math.min(...swatches.map(node => node.x)), right = Math.max(...swatches.map(node => node.x + node.width));
      const top = Math.min(...swatches.map(node => node.y)), bottom = Math.max(...swatches.map(node => node.y + node.height));
      expect((left + right) / 2).toBeCloseTo(scene.width / 2);
      expect((top + bottom) / 2).toBeCloseTo(scene.height / 2);
      expect(scene.nodes.find(node => node.id === title.id)).toEqual(title);
      expect(reelElementSchema.safeParse(scene).success).toBe(true);
    }
  }
});

test("all composition templates fade out on the clip clock, including trimmed clips", () => {
  for (const template of elementTemplates) {
    for (const node of template.create().nodes) {
      expect(node.animation.exit).not.toBe("none");
      expect(nodeMotion(node, 2, 5).opacity).toBe(1);
      expect(nodeMotion(node, 5, 5).opacity).toBeCloseTo(0);
      const middle = nodeMotion(node, 4.95, 5);
      expect(middle.opacity).toBeGreaterThan(0); expect(middle.opacity).toBeLessThan(1);
      expect(middle).toEqual(nodeMotion(node, 4.95, 5));
      expect(nodeMotion(node, .1, .1).opacity).toBeCloseTo(0);
    }
  }
});

test("legacy animations keep their behavior and optional exits validate portably", () => {
  const scene = elementTemplates[0]!.create(), node = scene.nodes[0]!;
  delete node.animation.exit; delete node.animation.exitDuration;
  expect(reelElementSchema.parse(scene)).toEqual(scene);
  expect(nodeMotion(node, 4.99, 5).opacity).toBe(1);
  node.animation = { ...node.animation, enter: "none", exit: "slide", exitDuration: .4 };
  expect(nodeMotion(node, 4.8, 5).y).toBeCloseTo(node.height * .25);
  expect(reelElementSchema.safeParse({ ...scene, nodes: [{ ...node, animation: { ...node.animation, exitDuration: -1 } }] }).success).toBe(false);
  node.animation.exit = "none";
  expect(nodeMotion(node, 4.99, 5).opacity).toBe(1);
});
