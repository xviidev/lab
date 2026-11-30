import { clipVideoTime, sortedClips, type ReelProject } from "@evetry/core/reel-document";
import { MediaPool } from "./media-pool";
import { incomingTransition, transitionProgress } from "./transitions";
import { drawShape, drawComposition } from "./elements";
import { canvasFont, prepareReelFonts } from "./fonts";
import { transitionVisual } from "./transition-visual";
import { textLayout } from "./text-layout";

export async function renderFrame(
  canvas: HTMLCanvasElement,
  project: ReelProject,
  time: number,
  pool: MediaPool,
  maxDimension?: number,
) {
  await prepareReelFonts(project);
  const scale = maxDimension
    ? Math.min(1, maxDimension / Math.max(project.width, project.height))
    : 1;
  const width = Math.max(1, Math.round(project.width * scale));
  const height = Math.max(1, Math.round(project.height * scale));
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas tidak tersedia.");
  ctx.setTransform(width / project.width, 0, 0, height / project.height, 0, 0);
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, project.width, project.height);
  const order = { video: 0, element: 1, text: 2, audio: 3 };
  for (const track of [...project.tracks].sort((a, b) => order[a.kind] - order[b.kind])) {
    if (track.hidden || track.kind === "audio") continue;
    for (const clip of track.kind === "video" ? sortedClips(track) : track.clips) {
      if (time < clip.start || time >= clip.start + clip.duration) continue;
      const t = clip.transform;
      ctx.save();
      try {
        const transition = incomingTransition(track, clip), progress = transitionProgress(track, clip, time);
        const alpha = transition ? transitionVisual(ctx, transition.kind, progress, project.width, project.height) : 1;
        ctx.translate(project.width / 2 + t.x, project.height / 2 + t.y);
        ctx.rotate((t.rotation * Math.PI) / 180);
        ctx.scale(t.scale, t.scale);
        ctx.globalAlpha = t.opacity * alpha;
        if (clip.text) {
          ctx.font = canvasFont(clip.text.fontFamily ?? "Figtree", clip.text.fontWeight ?? 400, clip.text.fontSize);
          const layout = textLayout(clip.text);
          const background = clip.text.background;
          if (background && background.opacity > 0) {
            ctx.save();
            ctx.globalAlpha *= background.opacity;
            ctx.fillStyle = background.color;
            ctx.fillRect(layout.x - layout.width / 2, layout.y - layout.height / 2, layout.width, layout.height);
            ctx.restore();
          }
          ctx.fillStyle = clip.text.color;
          ctx.textAlign = clip.text.align;
          ctx.textBaseline = "middle";
          const { stroke = "#000000", strokeWidth = 0 } = clip.text;
          if (strokeWidth > 0) {
            ctx.strokeStyle = stroke;
            ctx.lineWidth = strokeWidth;
            ctx.lineJoin = "round";
          }
          layout.lines.forEach((line, i) => {
            const y = i * layout.lineHeight;
            if (strokeWidth > 0) ctx.strokeText(line, 0, y);
            ctx.fillText(line, 0, y);
          });
        } else if (clip.element?.kind === "composition") {
          drawComposition(ctx, clip.element, time - clip.start, clip.duration);
        } else if (clip.element?.kind === "shape") {
          drawShape(ctx, clip.element);
        } else if (clip.element?.kind === "image" && clip.assetId) {
          const image = await pool.getImageFrame(clip.assetId);
          const ratio = Math.min(clip.element.width / image.displayWidth, clip.element.height / image.displayHeight);
          const w = image.displayWidth * ratio, h = image.displayHeight * ratio;
          image.draw(ctx, -w / 2, -h / 2, w, h);
        } else if (clip.assetId) {
          const sample = project.assets.find(asset => asset.id === clip.assetId)?.kind === "image"
            ? await pool.getImageFrame(clip.assetId)
            : await pool.getVideoFrame(clip.id, clip.assetId, clipVideoTime(clip, time - clip.start));
          if (sample) {
            try {
              const scale = Math.min(
                project.width / sample.displayWidth,
                project.height / sample.displayHeight,
              );
              const w = sample.displayWidth * scale,
                h = sample.displayHeight * scale;
              sample.draw(ctx, -w / 2, -h / 2, w, h);
            } finally {
              sample.close();
            }
          }
        }
      } finally {
        ctx.restore();
      }
    }
  }
}
