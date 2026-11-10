import type { ReelTransition } from "@evetry/core/reel-document";

export const transitionPresets: readonly { id: ReelTransition["kind"] | "none"; label: string; duration?: number }[] = [
  { id: "jump", label: "Lompat", duration: 0.28 },
  { id: "none", label: "Langsung" }, { id: "fade", label: "Larut" },
  { id: "wipe", label: "Usap kanan" }, { id: "wipe-left", label: "Usap kiri" },
  { id: "wipe-up", label: "Usap atas" }, { id: "wipe-down", label: "Usap bawah" },
  { id: "slide", label: "Geser kiri" }, { id: "slide-right", label: "Geser kanan" },
  { id: "slide-up", label: "Geser atas" }, { id: "slide-down", label: "Geser bawah" },
  { id: "circle", label: "Lingkaran" }, { id: "diamond", label: "Berlian" },
  { id: "blinds", label: "Tirai" }, { id: "zoom", label: "Perbesar" },
  { id: "snap-zoom", label: "Zoom sentak", duration: 0.14 },
  { id: "whip", label: "Sentak samping", duration: 0.16 },
];

export function defaultTransitionDuration(kind: ReelTransition["kind"] | "none") {
  return transitionPresets.find(preset => preset.id === kind)?.duration ?? 0.5;
}

export function jumpPose(progress: number) {
  const p = Math.max(0, Math.min(1, progress));
  const smooth = p * p * p * (10 + p * (-15 + 6 * p));
  const hop = Math.sin(Math.PI * p) ** 2;
  return { y: -0.018 * hop, scale: 1 + 0.06 * hop + 0.025 * (1 - smooth), opacity: smooth };
}

/** Incoming picture only; caller saves/restores. Shared by real video and generated GIFs. */
export function transitionVisual(ctx: CanvasRenderingContext2D, kind: ReelTransition["kind"], progress: number, w: number, h: number) {
  const p = Math.max(0, Math.min(1, progress));
  if (p >= 1) return 1;
  if (kind === "jump") {
    const pose = jumpPose(p);
    ctx.translate(w / 2, h / 2 + h * pose.y); ctx.scale(pose.scale, pose.scale); ctx.translate(-w / 2, -h / 2);
    return pose.opacity;
  }
  if (kind === "snap-zoom") {
    const out = p - 1, back = 1 + 2.70158 * out ** 3 + 1.70158 * out ** 2;
    const scale = 1 + 0.5 * (1 - back);
    ctx.translate(w / 2, h / 2); ctx.scale(scale, scale); ctx.translate(-w / 2, -h / 2);
    return Math.min(1, p * 8);
  }
  if (kind === "whip") { ctx.translate(w * (1 - p) ** 4, 0); return 1; }
  if (kind === "fade") return p;
  if (kind === "zoom") {
    const scale = 0.65 + 0.35 * p;
    ctx.translate(w / 2, h / 2); ctx.scale(scale, scale); ctx.translate(-w / 2, -h / 2);
    return p;
  }
  if (kind.startsWith("slide")) {
    ctx.translate(kind === "slide" ? w * (1 - p) : kind === "slide-right" ? -w * (1 - p) : 0,
      kind === "slide-up" ? h * (1 - p) : kind === "slide-down" ? -h * (1 - p) : 0);
    return 1;
  }
  ctx.beginPath();
  if (kind === "wipe") ctx.rect(0, 0, w * p, h);
  else if (kind === "wipe-left") ctx.rect(w * (1 - p), 0, w * p, h);
  else if (kind === "wipe-up") ctx.rect(0, h * (1 - p), w, h * p);
  else if (kind === "wipe-down") ctx.rect(0, 0, w, h * p);
  else if (kind === "circle") ctx.arc(w / 2, h / 2, Math.hypot(w, h) / 2 * p, 0, Math.PI * 2);
  else if (kind === "diamond") {
    const radius = (w + h) / 2 * p;
    ctx.moveTo(w / 2, h / 2 - radius); ctx.lineTo(w / 2 + radius, h / 2);
    ctx.lineTo(w / 2, h / 2 + radius); ctx.lineTo(w / 2 - radius, h / 2); ctx.closePath();
  } else if (kind === "blinds") {
    for (let i = 0; i < 10; i++) ctx.rect(i * w / 10, 0, w / 10 * p, h);
  }
  ctx.clip(); return 1;
}
