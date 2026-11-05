import type { ReelComposition, ReelElementNode } from "@evetry/core/reel-document";

export function createElementNode(kind: ReelElementNode["kind"], patch: Partial<ReelElementNode> = {}): ReelElementNode {
  return { id: crypto.randomUUID(), name: kind === "text" ? "Teks" : kind === "logo" ? "Logo Evetry" : "Bentuk",
    kind, x: 0, y: 0, width: 160, height: 160, rotation: 0, opacity: 1,
    fill: "#ffffff", stroke: "#ffffff", strokeWidth: 0, radius: 16, shape: "rectangle",
    text: "Judul", fontSize: 56, fontFamily: "Outfit", fontWeight: 700, align: "center",
    animation: { enter: "none", duration: 0.5, delay: 0, loop: "none", period: 2 }, ...patch };
}

type ElementTemplate = { id: string; name: string; create: () => ReelComposition };
const composition = (templateId: string, width: number, height: number, nodes: ReelElementNode[]): ReelComposition =>
  ({ kind: "composition", version: 1, templateId, width, height, nodes });

/** Templates create independent editable scenes; no live link or executable document data. */
export const elementTemplates: readonly ElementTemplate[] = [
  { id: "fashion-palette", name: "Palet warna", create: () => composition("fashion-palette", 600, 120,
    ["#eee5d8", "#bda58c", "#6f7e66", "#394b59", "#252329"].map((fill, i) => createElementNode("shape", {
      name: `Warna ${i + 1}`, shape: "ellipse", x: i * 120 + 10, y: 10, width: 100, height: 100, fill,
      stroke: "#ffffff", strokeWidth: 3,
      animation: { enter: "soft-pop", duration: 0.24, delay: i * 0.06, loop: "none", period: 2 },
    }))) },
  { id: "number", name: "Nomor", create: () => composition("number", 256, 192, [
    createElementNode("text", { name: "Nomor", text: "1", width: 256, height: 192, fontSize: 160, fill: "#ffffff",
      stroke: "#000000", strokeWidth: 0,
      animation: { enter: "soft-pop", duration: 0.12, delay: 0, loop: "none", period: 2 } }),
  ]) },
  { id: "title", name: "Judul", create: () => composition("title", 720, 220, [
    createElementNode("shape", { name: "Latar judul", width: 720, height: 220, fill: "#171717", radius: 20, opacity: 0.9 }),
    createElementNode("text", { name: "Judul", x: 32, y: 24, width: 656, height: 96, fontSize: 64, text: "Mix & Match", align: "left" }),
    createElementNode("text", { name: "Subjudul", x: 32, y: 128, width: 656, height: 56, fontSize: 32, fontWeight: 400, text: "Pilihan gaya hari ini", align: "left", fill: "#d4d4d4" }),
  ]) },
  { id: "evetry-logo", name: "Logo Evetry", create: () => composition("evetry-logo", 440, 96, [
    createElementNode("logo", { width: 440, height: 96,
      animation: { enter: "pop", duration: 0.6, delay: 0, loop: "float", period: 3 } }),
  ]) },
];

/** Same deterministic clock for preview and exported frames; never wall-clock animation. */
export function nodeMotion(node: ReelElementNode, time: number) {
  const { enter, duration, delay, loop, period } = node.animation;
  const progress = Math.max(0, Math.min(1, (time - delay) / duration));
  const eased = 1 - (1 - progress) ** 3;
  const phase = Math.max(0, time - delay - duration) / period * Math.PI * 2;
  const smooth = progress * progress * (3 - 2 * progress);
  return { opacity: time < delay ? 0 : enter === "none" ? 1 : enter === "soft-pop" ? smooth : progress,
    scale: (enter === "pop" ? 0.6 + eased * 0.4 : enter === "soft-pop" ? 0.92 + smooth * 0.08 : 1) * (loop === "pulse" ? 1 + Math.sin(phase) * 0.04 : 1),
    y: (enter === "slide" ? (1 - eased) * node.height * 0.5 : 0) + (loop === "float" ? Math.sin(phase) * node.height * 0.06 : 0) };
}

export function arrangePalette(element: ReelComposition, size: number, gap: number, vertical: boolean): ReelComposition {
  let index = 0;
  const nodes = element.nodes.map(node => {
    if (node.kind !== "shape") return node;
    const offset = 10 + index++ * (size + gap);
    return { ...node, x: vertical ? 10 : offset, y: vertical ? offset : 10, width: size, height: size };
  });
  return { ...element, nodes,
    width: Math.min(10000, Math.max(size + 20, ...nodes.map(node => node.x + node.width + 10))),
    height: Math.min(10000, Math.max(size + 20, ...nodes.map(node => node.y + node.height + 10))) };
}
