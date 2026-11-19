import type { ReelComposition, ReelElementNode } from "@evetry/core/reel-document";
import { getBrandLogo } from "./logos";

export function createElementNode(kind: ReelElementNode["kind"], patch: Partial<ReelElementNode> = {}): ReelElementNode {
  return { id: crypto.randomUUID(), name: kind === "text" ? "Teks" : kind === "logo" ? getBrandLogo(patch.logo).name : "Bentuk",
    kind, x: 0, y: 0, width: 160, height: 160, rotation: 0, opacity: 1,
    fill: "#ffffff", stroke: "#ffffff", strokeWidth: 0, radius: 16, shape: "rectangle",
    text: "Judul", fontSize: 56, fontFamily: "Outfit", fontWeight: 700, align: "center",
    ...(kind === "logo" ? { logo: "evetry" as const } : {}),
    ...patch, animation: { enter: "none", duration: 0.5, delay: 0, loop: "none", period: 2,
      exit: "fade", exitDuration: 0.2, ...patch.animation } };
}

type Frame = Pick<ReelComposition, "width" | "height">;

/** Positions are measured from frame center; size is the scaled element extent on that axis. */
export interface ElementPlacement {
  fit?: { width: number; height: number } | { shortSide: number };
  x?: (frame: Frame, size: number) => number;
  y?: (frame: Frame, size: number) => number;
  opacity?: number;
}

type ElementTemplate = {
  id: string;
  name: string;
  placement: ElementPlacement;
  duration?: number;
  create: () => ReelComposition;
};
const composition = (templateId: string, width: number, height: number, nodes: ReelElementNode[]): ReelComposition =>
  ({ kind: "composition", version: 1, templateId, width, height, nodes });

/** Templates create independent editable scenes; no live link or executable document data. */
export const elementTemplates: readonly ElementTemplate[] = [
  { id: "fashion-palette", name: "Palet warna",
    placement: { fit: { width: 0.42, height: 0.065 }, y: (frame, height) => frame.height * 0.22 - height / 2 },
    create: () => composition("fashion-palette", 600, 120,
    ["#eee5d8", "#bda58c", "#6f7e66", "#394b59", "#252329"].map((fill, i) => createElementNode("shape", {
      name: `Warna ${i + 1}`, shape: "ellipse", x: i * 120 + 10, y: 10, width: 100, height: 100, fill,
      stroke: "#ffffff", strokeWidth: 3,
      animation: { enter: "soft-pop", duration: 0.24, delay: i * 0.06, loop: "none", period: 2 },
    }))) },
  { id: "number", name: "Nomor",
    placement: { fit: { shortSide: 0.32 } }, duration: 1.4,
    create: () => composition("number", 256, 192, [
    createElementNode("text", { name: "Nomor", text: "1", width: 256, height: 192, fontSize: 160, fill: "#ffffff",
      stroke: "#000000", strokeWidth: 0,
      animation: { enter: "soft-pop", duration: 0.12, delay: 0, loop: "none", period: 2, exit: "soft-pop", exitDuration: 0.16 } }),
  ]) },
  { id: "title", name: "Judul",
    placement: { fit: { width: 0.82, height: 0.18 }, y: frame => frame.height * 0.22 },
    create: () => composition("title", 720, 220, [
    createElementNode("shape", { name: "Latar judul", width: 720, height: 220, fill: "#171717", radius: 20, opacity: 0.9 }),
    createElementNode("text", { name: "Judul", x: 32, y: 24, width: 656, height: 96, fontSize: 64, text: "Mix & Match", align: "left" }),
    createElementNode("text", { name: "Subjudul", x: 32, y: 128, width: 656, height: 56, fontSize: 32, fontWeight: 400, text: "Pilihan gaya hari ini", align: "left", fill: "#d4d4d4" }),
  ]) },
  { id: "evetry-logo", name: "Logo Evetry",
    placement: {
      fit: { width: 0.19, height: 0.055 },
      y: (frame, height) => {
        const inset = frame.height > frame.width ? frame.height * 0.15 : Math.min(frame.width, frame.height) * 0.06;
        return -frame.height / 2 + inset + height / 2;
      },
    },
    create: () => composition("evetry-logo", 440, 96, [
    createElementNode("logo", { width: 440, height: 96,
      animation: { enter: "soft-pop", duration: 0.22, delay: 0, loop: "logo-reveal", period: 3.35 } }),
  ]) },
  { id: "caseflip-logo", name: "Logo Caseflip",
    placement: { fit: { width: 0.16, height: 0.065 }, y: frame => -775 * (frame.height / 1920), opacity: 0.75 },
    create: () => composition("caseflip-logo", 300, 96, [
    createElementNode("logo", { logo: "caseflip", width: 300, height: 96,
      animation: { enter: "soft-pop", duration: 0.22, delay: 0, loop: "logo-reveal", period: 3.35 } }),
  ]) },
];

type NodeAnimation = ReelElementNode["animation"];

function exitWindow(animation: NodeAnimation, clipDuration: number) {
  return animation.exit && animation.exit !== "none"
    ? Math.min(animation.exitDuration ?? 0.2, clipDuration / 2) : 0;
}

/** Fit complete cycles before the clip's exit. Very short clips hold the icon. */
export function logoReveal(time: number, animation: NodeAnimation, clipDuration = Infinity) {
  const { delay } = animation;
  const minimumLoopPeriod = 3.35;
  const period = Math.max(minimumLoopPeriod, animation.period);
  const elapsed = Math.max(0, time - delay);
  const available = Math.max(0, clipDuration - exitWindow(animation, clipDuration) - delay);
  const cycles = available < 1.15 ? 0 : Math.max(1,
    Math.min(Math.round(available / period), Math.floor(available / minimumLoopPeriod)));
  const fittedPeriod = Number.isFinite(cycles) && cycles > 0
    ? Math.min(period * 1.2, available / cycles) : period;
  const lastCycle = elapsed >= fittedPeriod * (cycles - 1);
  // The final cycle may borrow time from the hold so the logo can close fully.
  const iconHold = lastCycle ? Math.min(0.55, fittedPeriod * 0.42) : 0.55;
  const fullLogoHold = lastCycle ? Math.min(2, (fittedPeriod - iconHold) * 0.74) : 2;
  const motionDuration = fittedPeriod - iconHold - fullLogoHold;
  const openingDuration = motionDuration * (0.23 / 0.42);
  const motionTime = Math.max(0, elapsed % fittedPeriod - iconHold);
  let phase = 0;
  if (elapsed < fittedPeriod * cycles && elapsed < available) {
    phase = motionTime < openingDuration
      ? 0.26 + motionTime / motionDuration * 0.42
      : 0.81 + Math.max(0, motionTime - openingDuration - fullLogoHold) / motionDuration * 0.42;
  }
  const ease = (start: number, end: number) => {
    const progress = Math.max(0, Math.min(1, (phase - start) / (end - start)));
    return progress * progress * (3 - 2 * progress);
  };
  const open = ease(0.26, 0.39), close = ease(0.9, 1);
  const lean = 4 * (close * (1 - close) - open * (1 - open));
  return { iconShift: 1 - open + close, lean,
    wordmark: ease(0.39, 0.49) * (1 - ease(0.81, 0.9)) };
}

/** Same deterministic clock for preview and exported frames; never wall-clock animation. */
export function nodeMotion(node: ReelElementNode, time: number, clipDuration = Infinity) {
  const { enter, duration, delay, loop, period } = node.animation;
  const progress = Math.max(0, Math.min(1, (time - delay) / duration));
  const eased = 1 - (1 - progress) ** 3;
  const phase = Math.max(0, time - delay - duration) / period * Math.PI * 2;
  const smooth = progress * progress * (3 - 2 * progress);
  const exit = node.animation.exit ?? "none";
  const exitDuration = exitWindow(node.animation, clipDuration);
  const out = Number.isFinite(clipDuration) && exitDuration > 0
    ? Math.max(0, Math.min(1, (time - clipDuration + exitDuration) / exitDuration)) : 0;
  const outSmooth = out * out * (3 - 2 * out);
  return { opacity: (time < delay ? 0 : enter === "none" ? 1 : enter === "soft-pop" ? smooth : progress) * (1 - outSmooth),
    scale: (enter === "pop" ? 0.6 + eased * 0.4 : enter === "soft-pop" ? 0.92 + smooth * 0.08 : 1) * (loop === "pulse" ? 1 + Math.sin(phase) * 0.04 : 1) * (exit === "pop" ? 1 - outSmooth * .4 : exit === "soft-pop" ? 1 - outSmooth * .08 : 1),
    y: (enter === "slide" ? (1 - eased) * node.height * 0.5 : 0) + (loop === "float" ? Math.sin(phase) * node.height * 0.06 : 0) + (exit === "slide" ? outSmooth * node.height * .5 : 0) };
}

export function arrangePalette(element: ReelComposition, size: number, gap: number, vertical: boolean): ReelComposition {
  const count = element.nodes.filter(node => node.kind === "shape").length;
  const span = count * size + Math.max(0, count - 1) * gap;
  const rowWidth = (vertical ? size : span) + 20;
  const rowHeight = (vertical ? span : size) + 20;
  const others = element.nodes.filter(node => node.kind !== "shape");
  const width = Math.min(10000, Math.max(rowWidth, ...others.map(node => node.x + node.width + 10)));
  const height = Math.min(10000, Math.max(rowHeight, ...others.map(node => node.y + node.height + 10)));
  let index = 0;
  const nodes = element.nodes.map(node => {
    if (node.kind !== "shape") return node;
    const offset = 10 + index++ * (size + gap);
    return { ...node, x: (width - rowWidth) / 2 + (vertical ? 10 : offset),
      y: (height - rowHeight) / 2 + (vertical ? offset : 10), width: size, height: size };
  });
  return { ...element, nodes, width, height };
}
