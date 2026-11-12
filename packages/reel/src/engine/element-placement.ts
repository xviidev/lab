import { defaultReelTransform, timelineDuration, type ReelClip, type ReelElement, type ReelProject, type ReelTransform } from "@evetry/core/reel-document";

type Frame = Pick<ReelProject, "width" | "height">;
export function elementClipDuration(project: ReelProject, element: ReelElement, start: number) {
  const preferred = element.kind === "composition" && element.templateId === "number" ? 1.4 : 5;
  const remaining = Math.max(0, timelineDuration(project) - start);
  return Math.max(1 / project.fps, Math.min(preferred, remaining || preferred));
}
export function placeElement(frame: Frame, element: ReelElement, role: "image" | "icon" = "image", currentScale?: number): ReelTransform {
  const { width: w, height: h } = frame, short = Math.min(w, h), margin = short * 0.06;
  let width = w * 0.5, height = h * 0.4;
  let anchor: "center" | "bottom" | "title" | "top" | "right" = "center";
  if (element.kind === "composition") {
    if (element.templateId === "fashion-palette") { width = w * 0.42; height = h * 0.065; anchor = "bottom"; }
    if (element.templateId === "title") { width = w * 0.82; height = h * 0.18; anchor = "title"; }
    if (element.templateId === "number") { width = height = short * 0.32; anchor = "center"; }
    if (element.templateId === "evetry-logo") { width = w * 0.19; height = h * 0.055; anchor = "top"; }
    if (element.templateId === "caseflip-logo") { width = w * 0.16; height = h * 0.065; anchor = "top"; }
  } else if (element.kind === "image" && role === "icon") {
    width = height = short * 0.14; anchor = "right";
  } else if (element.kind === "shape") {
    return { ...defaultReelTransform };
  }
  const scale = currentScale ?? Math.min(width / element.width, height / element.height);
  const ew = element.width * scale, eh = element.height * scale;
  const x = anchor === "right" ? w / 2 - margin - ew / 2 : 0;
  const y = anchor === "bottom" ? h * 0.22 - eh / 2 : anchor === "title" ? h * 0.22 :
    anchor === "top" ? -h / 2 + (h > w ? h * 0.15 : margin) + eh / 2 : 0;
  return { ...defaultReelTransform, x, y, scale };
}

export function defaultImageElement(frame: Frame, width: number, height: number, icon = false): ReelElement {
  const ratio = Math.min(frame.width * (icon ? 0.14 : 0.5) / width, frame.height * (icon ? 0.14 : 0.4) / height, 1);
  return { kind: "image", width: width * ratio, height: height * ratio };
}

export function defaultShapeElement(frame: Frame, shape: Extract<ReelElement, { kind: "shape" }>["shape"]): ReelElement {
  const size = Math.min(frame.width, frame.height);
  return { kind: "shape", shape, width: size * (shape === "rectangle" || shape === "arrow" ? 0.36 : 0.28),
    height: size * (shape === "rectangle" || shape === "arrow" ? 0.24 : 0.28),
    fill: "#4f46e5", stroke: "#ffffff", strokeWidth: 0, radius: size * 0.02 };
}

export function defaultText(frame: Frame) {
  return { text: { value: "Teks", fontSize: Math.min(96, Math.max(12, Math.min(frame.width, frame.height) * 0.05)),
    color: "#ffffff", align: "center" as const, fontFamily: "Figtree" as const, fontWeight: 600 as const },
    transform: { ...defaultReelTransform, y: frame.height * 0.08 } };
}

/** Restore the anchor while retaining size, rotation and opacity edits. */
export function resetOverlayPosition(frame: Frame, clip: ReelClip, role: "image" | "icon" = "image"): ReelTransform {
  const position = clip.element ? placeElement(frame, clip.element, role, clip.transform.scale)
    : clip.text ? defaultText(frame).transform : defaultReelTransform;
  return { ...clip.transform, x: position.x, y: position.y };
}
