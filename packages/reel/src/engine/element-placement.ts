import { defaultReelTransform, timelineDuration, type ReelClip, type ReelElement, type ReelProject, type ReelTransform } from "@evetry/core/reel-document";

import { elementTemplates, type ElementPlacement } from "./element-templates";

type Frame = Pick<ReelProject, "width" | "height">;

const imagePlacement: ElementPlacement = { fit: { width: 0.5, height: 0.4 } };
const iconPlacement: ElementPlacement = {
  fit: { shortSide: 0.14 },
  x: (frame, width) => frame.width / 2 - Math.min(frame.width, frame.height) * 0.06 - width / 2,
};
const textPlacement: ElementPlacement = { y: frame => -frame.height / 6 };

function templateFor(element: ReelElement) {
  return element.kind === "composition" ? elementTemplates.find(template => template.id === element.templateId) : undefined;
}

export function elementClipDuration(project: ReelProject, element: ReelElement, start: number) {
  const preferred = templateFor(element)?.duration ?? 5;
  const remaining = Math.max(0, timelineDuration(project) - start);
  return Math.max(1 / project.fps, Math.min(preferred, remaining || preferred));
}

function fittedScale(frame: Frame, element: Frame, fit: ElementPlacement["fit"]) {
  if (!fit) return 1;
  if ("shortSide" in fit) return Math.min(frame.width, frame.height) * fit.shortSide / Math.max(element.width, element.height);
  return Math.min(frame.width * fit.width / element.width, frame.height * fit.height / element.height);
}

function transformFor(frame: Frame, placement: ElementPlacement, width = 0, height = 0, scale = 1): ReelTransform {
  return {
    ...defaultReelTransform,
    x: placement.x?.(frame, width * scale) ?? 0,
    y: placement.y?.(frame, height * scale) ?? 0,
    opacity: placement.opacity ?? defaultReelTransform.opacity,
    scale,
  };
}

export function placeElement(frame: Frame, element: ReelElement, role: "image" | "icon" = "image", currentScale?: number): ReelTransform {
  let placement: ElementPlacement = {};
  if (element.kind === "composition") placement = templateFor(element)?.placement ?? imagePlacement;
  if (element.kind === "image") placement = role === "icon" ? iconPlacement : imagePlacement;
  const scale = currentScale ?? fittedScale(frame, element, placement.fit);
  return transformFor(frame, placement, element.width, element.height, scale);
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
  return { text: { value: "Teks", fontSize: 32, boxWidth: Math.round(frame.width * 0.8),
    color: "#ffffff", align: "center" as const, fontFamily: "Figtree" as const, fontWeight: 400 as const },
    transform: transformFor(frame, textPlacement) };
}

/** Restore the anchor while retaining size, rotation and opacity edits. */
export function resetOverlayPosition(frame: Frame, clip: ReelClip, role: "image" | "icon" = "image"): ReelTransform {
  const position = clip.element ? placeElement(frame, clip.element, role, clip.transform.scale)
    : clip.text ? defaultText(frame).transform : defaultReelTransform;
  return { ...clip.transform, x: position.x, y: position.y };
}
