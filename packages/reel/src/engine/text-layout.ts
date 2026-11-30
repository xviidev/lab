import type { ReelText, ReelTransform } from "@evetry/core/reel-document";
import { canvasFont } from "./fonts";

const characters = new Intl.Segmenter("id", { granularity: "grapheme" });

/** Resize all caption dimensions together so wrapping and relative spacing stay consistent. */
export function resizeCaption(text: ReelText, factor: number): ReelText {
  const maxFactor = Math.min(Math.max(2000, text.fontSize) / text.fontSize,
    text.boxWidth ? 10000 / text.boxWidth : Infinity,
    text.strokeWidth ? 100 / text.strokeWidth : Infinity,
    text.background?.padding ? 200 / text.background.padding : Infinity);
  const minFactor = Math.max(Math.min(1, text.fontSize) / text.fontSize, text.boxWidth ? 1 / text.boxWidth : 0);
  const ratio = Math.max(minFactor, Math.min(maxFactor, factor));
  return { ...text, fontSize: text.fontSize * ratio,
    boxWidth: text.boxWidth === undefined ? undefined : text.boxWidth * ratio,
    strokeWidth: text.strokeWidth === undefined ? undefined : text.strokeWidth * ratio,
    background: text.background && { ...text.background, padding: text.background.padding * ratio } };
}

export function wrapText(value: string, limit: number | undefined, measure: (line: string) => number) {
  const lines: string[] = [];
  for (const paragraph of value.split("\n")) {
    if (!limit || measure(paragraph) <= limit) {
      lines.push(paragraph);
      continue;
    }
    let line = "";
    for (const word of paragraph.trim().split(/\s+/u)) {
      const next = line ? line + " " + word : word;
      if (measure(next) <= limit) { line = next; continue; }
      if (line) lines.push(line);
      if (measure(word) <= limit) { line = word; continue; }
      line = "";
      for (const { segment: letter } of characters.segment(word)) {
        if (line && measure(line + letter) > limit) { lines.push(line); line = ""; }
        line += letter;
      }
    }
    lines.push(line);
  }
  return lines;
}

let measurement: CanvasRenderingContext2D | null = null;
function measureLayout(text: ReelText) {
  measurement ??= document.createElement("canvas").getContext("2d")!;
  measurement.font = canvasFont(text.fontFamily ?? "Figtree", text.fontWeight ?? 400, text.fontSize);
  const measure = (line: string) => measurement!.measureText(line).width;
  const lines = wrapText(text.value, text.boxWidth, measure);
  const contentWidth = text.boxWidth ?? Math.max(1, ...lines.map(measure));
  const padding = (text.background?.padding ?? 0) + (text.strokeWidth ?? 0) / 2;
  const width = contentWidth + padding * 2;
  const lineHeight = text.fontSize * 1.2;
  const height = lines.length * lineHeight + padding * 2;
  const x = text.align === "left" ? contentWidth / 2 : text.align === "right" ? -contentWidth / 2 : 0;
  const y = (lines.length - 1) * lineHeight / 2;
  return { lines, width, height, x, y, contentWidth, lineHeight };
}

const layouts = new WeakMap<ReelText, ReturnType<typeof measureLayout>>();
export function textLayout(text: ReelText) {
  const cached = layouts.get(text);
  if (cached) return cached;
  const layout = measureLayout(text);
  if (document.fonts.check(measurement!.font)) layouts.set(text, layout);
  return layout;
}

export function positionCaption(frame: { width: number; height: number }, transform: ReelTransform,
  bounds: Pick<ReturnType<typeof textLayout>, "x" | "y" | "height" | "width">, position: "Atas" | "Tengah" | "Bawah") {
  const angle = transform.rotation * Math.PI / 180;
  const cos = Math.cos(angle), sin = Math.sin(angle), scale = transform.scale;
  const halfHeight = scale * (Math.abs(sin) * bounds.width + Math.abs(cos) * bounds.height) / 2;
  const offset = Math.max(0, frame.height * 0.4 - halfHeight);
  return { ...transform, x: -scale * (bounds.x * cos - bounds.y * sin),
    y: (position === "Atas" ? -offset : position === "Bawah" ? offset : 0) - scale * (bounds.x * sin + bounds.y * cos) };
}
