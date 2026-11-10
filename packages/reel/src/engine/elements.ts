import type { ReelElement, ReelComposition } from "@evetry/core/reel-document";
import { EVETRY_LOGO_PATH } from "@evetry/ui/lib/evetry-logo";
import { logoReveal, nodeMotion } from "./element-templates";
import { canvasFont } from "./fonts";

let logo: Path2D | undefined;
// Coordinates in the original 110 × 24 logo viewBox.
const ICON_WIDTH = 24;
const WORDMARK_LEFT = 32.7;
const CENTER_ICON_OFFSET = 43.45;

function drawLogoReveal(ctx: CanvasRenderingContext2D, time: number, duration: number, animation: ReelComposition["nodes"][number]["animation"]) {
  const path = logo ??= new Path2D(EVETRY_LOGO_PATH);
  const { iconShift, lean, wordmark } = logoReveal(time, animation, duration);
  if (wordmark === 1) {
    ctx.fill(path);
    return;
  }
  ctx.save();
  const effort = Math.abs(lean);
  ctx.translate(CENTER_ICON_OFFSET * iconShift + 12, 12 + 1.15 * effort);
  ctx.rotate(lean * Math.PI * 7 / 180);
  ctx.scale(1 - 0.05 * effort, 1 - 0.05 * effort);
  ctx.translate(-12, -12);
  ctx.beginPath();
  ctx.rect(0, 0, ICON_WIDTH, 24);
  ctx.clip();
  ctx.fill(path);
  ctx.restore();
  if (wordmark > 0) {
    ctx.beginPath();
    ctx.rect(ICON_WIDTH, 0, WORDMARK_LEFT - ICON_WIDTH + (110 - WORDMARK_LEFT) * wordmark, 24);
    ctx.clip();
    ctx.fill(path);
  }
}
export function drawComposition(ctx: CanvasRenderingContext2D, element: ReelComposition, time: number, duration = Infinity) {
  for (const node of element.nodes) {
    const motion = nodeMotion(node, time, duration);
    ctx.save();
    ctx.translate(-element.width / 2 + node.x + node.width / 2, -element.height / 2 + node.y + node.height / 2 + motion.y);
    ctx.rotate(node.rotation * Math.PI / 180); ctx.scale(motion.scale, motion.scale);
    ctx.globalAlpha *= node.opacity * motion.opacity;
    if (node.kind === "shape") drawShape(ctx, { ...node, kind: "shape" });
    else if (node.kind === "logo") {
      const scale = Math.min(node.width / 110, node.height / 24);
      ctx.translate(-110 * scale / 2, -24 * scale / 2); ctx.scale(scale, scale);
      ctx.fillStyle = node.fill;
      if (node.animation.loop === "logo-reveal") drawLogoReveal(ctx, time, duration, node.animation);
      else ctx.fill(logo ??= new Path2D(EVETRY_LOGO_PATH));
    } else {
      ctx.font = canvasFont(node.fontFamily, node.fontWeight, node.fontSize);
      ctx.fillStyle = node.fill; ctx.textAlign = node.align; ctx.textBaseline = "middle";
      const lines = node.text.split("\n"), lineHeight = node.fontSize * 1.2;
      const x = node.align === "left" ? -node.width / 2 : node.align === "right" ? node.width / 2 : 0;
      lines.forEach((line, i) => {
        const y = (i - (lines.length - 1) / 2) * lineHeight;
        if (node.strokeWidth > 0) {
          ctx.strokeStyle = node.stroke; ctx.lineWidth = node.strokeWidth; ctx.lineJoin = "round";
          ctx.strokeText(line, x, y, node.width);
        }
        ctx.fillText(line, x, y, node.width);
      });
    }
    ctx.restore();
  }
}

export function drawShape(ctx: CanvasRenderingContext2D, element: Extract<ReelElement, { kind: "shape" }>) {
  const { width: w, height: h } = element;
  ctx.beginPath();
  if (element.shape === "rectangle") ctx.roundRect(-w / 2, -h / 2, w, h, Math.min(element.radius, w / 2, h / 2));
  else if (element.shape === "ellipse") ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
  else {
    const points = element.shape === "triangle" ? [[0, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]] :
      element.shape === "arrow" ? [[-w / 2, -h / 6], [0, -h / 6], [0, -h / 2], [w / 2, 0],
        [0, h / 2], [0, h / 6], [-w / 2, h / 6]] :
      Array.from({ length: 10 }, (_, i) => { const angle = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.45 : 1;
        return [Math.cos(angle) * w / 2 * r, Math.sin(angle) * h / 2 * r]; });
    points.forEach(([x, y], i) => i ? ctx.lineTo(x!, y!) : ctx.moveTo(x!, y!));
    ctx.closePath();
  }
  ctx.fillStyle = element.fill; ctx.fill();
  if (element.strokeWidth > 0) { ctx.strokeStyle = element.stroke; ctx.lineWidth = element.strokeWidth; ctx.stroke(); }
}
