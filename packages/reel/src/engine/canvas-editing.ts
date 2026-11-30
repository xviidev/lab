import type { ReelClip, ReelProject, ReelTrack } from "@evetry/core/reel-document";
import { useReel } from "../store/use-reel";
import { resizeCaption, textLayout } from "./text-layout";

export function visualSize(project: ReelProject, clip: ReelClip) {
  if (clip.element) return { width: clip.element.width, height: clip.element.height, x: 0, y: 0 };
  if (clip.text) return textLayout(clip.text);
  const asset = project.assets.find(item => item.id === clip.assetId);
  const ratio = Math.min(project.width / (asset?.width ?? project.width), project.height / (asset?.height ?? project.height));
  return { width: (asset?.width ?? project.width) * ratio, height: (asset?.height ?? project.height) * ratio, x: 0, y: 0 };
}
function local(project: ReelProject, clip: ReelClip, x: number, y: number) {
  const angle = -clip.transform.rotation * Math.PI / 180;
  const dx = x - project.width / 2 - clip.transform.x, dy = y - project.height / 2 - clip.transform.y;
  return { x: (dx * Math.cos(angle) - dy * Math.sin(angle)) / clip.transform.scale,
    y: (dx * Math.sin(angle) + dy * Math.cos(angle)) / clip.transform.scale };
}
export function drawCanvasSelection(canvas: HTMLCanvasElement, project: ReelProject, id: string | null, time: number) {
  const track = project.tracks.find(item => item.kind !== "audio" && !item.hidden && item.clips.some(clip => clip.id === id));
  const clip = track?.clips.find(item => item.id === id && time >= item.start && time < item.start + item.duration);
  if (!clip) return;
  const ctx = canvas.getContext("2d"); if (!ctx) return;
  const shift = visualSize(project, clip), { width, height } = shift, scale = canvas.width / project.width;
  const displayScale = canvas.getBoundingClientRect().width / project.width;
  ctx.save(); ctx.scale(scale, scale);
  ctx.translate(project.width / 2 + clip.transform.x, project.height / 2 + clip.transform.y);
  ctx.rotate(clip.transform.rotation * Math.PI / 180); ctx.scale(clip.transform.scale, clip.transform.scale);
  ctx.strokeStyle = getComputedStyle(canvas).getPropertyValue("--primary").trim() || "#4f46e5";
  ctx.lineWidth = 2 / displayScale / clip.transform.scale; ctx.strokeRect(shift.x - width / 2, shift.y - height / 2, width, height);
  const handle = 10 / displayScale / clip.transform.scale;
  ctx.fillStyle = "#ffffff"; ctx.fillRect(shift.x + width / 2 - handle / 2, shift.y + height / 2 - handle / 2, handle, handle);
  ctx.strokeRect(shift.x + width / 2 - handle / 2, shift.y + height / 2 - handle / 2, handle, handle);
  if (clip.text) {
    const side = clip.text.align === "right" ? -1 : 1;
    const left = shift.x + side * width / 2 - handle / 2;
    ctx.fillRect(left, shift.y - handle / 2, handle, handle);
    ctx.strokeRect(left, shift.y - handle / 2, handle, handle);
  }
  ctx.restore();
}

export function attachCanvasEditing(canvas: HTMLCanvasElement,
  draft: (project: ReelProject | null) => void, selected: (kind: ReelTrack["kind"]) => void) {
  let drag: { pointer: number; origin: ReelProject; trackId: string; clip: ReelClip; x: number; y: number;
    mode: "move" | "scale" | "width"; initialWidth: number; patch: Partial<ReelClip> } | null = null;
  const coordinates = (event: PointerEvent, project: ReelProject) => {
    const rect = canvas.getBoundingClientRect();
    return { x: (event.clientX - rect.left) / rect.width * project.width, y: (event.clientY - rect.top) / rect.height * project.height };
  };
  const down = (event: PointerEvent) => {
    const state = useReel.getState(), project = state.project;
    if (!project || state.playing || event.button !== 0) return;
    const point = coordinates(event, project), order = { text: 0, element: 1, video: 2, audio: 3 };
    for (const track of [...project.tracks].sort((a, b) => order[a.kind] - order[b.kind])) {
      if (track.hidden || track.kind === "audio") continue;
      for (const clip of [...track.clips].reverse()) {
        if (state.playhead < clip.start || state.playhead >= clip.start + clip.duration) continue;
        const size = visualSize(project, clip), p = local(project, clip, point.x, point.y);
        p.x -= size.x; p.y -= size.y;
        const tolerance = project.width / canvas.getBoundingClientRect().width * 12 / clip.transform.scale;
        const handle = state.selectedClipId === clip.id && Math.abs(p.x - size.width / 2) < tolerance && Math.abs(p.y - size.height / 2) < tolerance;
        const side = clip.text?.align === "right" ? -1 : 1;
        const widthHandle = state.selectedClipId === clip.id && clip.text && Math.abs(p.x - side * size.width / 2) < tolerance &&
          Math.abs(p.y) < tolerance && (!handle || Math.abs(p.y) < Math.abs(p.y - size.height / 2));
        if (!handle && !widthHandle && (Math.abs(p.x) > size.width / 2 || Math.abs(p.y) > size.height / 2)) continue;
        event.preventDefault(); canvas.focus({ preventScroll: true }); canvas.setPointerCapture(event.pointerId);
        state.setSelectedClip(clip.id);
        if (!handle && !widthHandle) selected(track.kind);
        drag = { pointer: event.pointerId, origin: project, trackId: track.id, clip, x: point.x, y: point.y,
          mode: widthHandle ? "width" : handle ? "scale" : "move", initialWidth: size.width, patch: {} };
        return;
      }
    }
    state.setSelectedClip(null);
  };
  const move = (event: PointerEvent) => {
    if (!drag || drag.pointer !== event.pointerId) return;
    if (useReel.getState().project !== drag.origin) { drag = null; draft(null); return; }
    const point = coordinates(event, drag.origin), initial = drag.clip.transform;
    const dx = point.x - drag.x, dy = point.y - drag.y;
    if (drag.mode === "width" && drag.clip.text) {
      const angle = initial.rotation * Math.PI / 180;
      const delta = (dx * Math.cos(angle) + dy * Math.sin(angle)) / initial.scale;
      const factor = drag.clip.text.align === "center" ? 2 : drag.clip.text.align === "right" ? -1 : 1;
      drag.patch = { text: resizeCaption(drag.clip.text, 1 + delta * factor / drag.initialWidth) };
    } else {
      const transform = drag.mode === "move" ? { ...initial,
      x: initial.x + (event.shiftKey && Math.abs(dy) > Math.abs(dx) ? 0 : dx),
      y: initial.y + (event.shiftKey && Math.abs(dx) > Math.abs(dy) ? 0 : dy) } : { ...initial,
      scale: Math.min(100, Math.max(0.05, initial.scale * Math.hypot(point.x - drag.origin.width / 2 - initial.x, point.y - drag.origin.height / 2 - initial.y) /
        Math.max(1, Math.hypot(drag.x - drag.origin.width / 2 - initial.x, drag.y - drag.origin.height / 2 - initial.y)))) };
      drag.patch = drag.mode === "scale" && drag.clip.text
        ? { text: resizeCaption(drag.clip.text, transform.scale / initial.scale) }
        : { transform };
    }
    const gesture = drag;
    draft({ ...gesture.origin, tracks: gesture.origin.tracks.map(track => track.id !== gesture.trackId ? track : {
      ...track, clips: track.clips.map(clip => clip.id === gesture.clip.id ? { ...clip, ...gesture.patch } : clip) }) });
  };
  const finish = (cancelled: boolean) => {
    const gesture = drag; drag = null; draft(null);
    if (gesture && !cancelled && useReel.getState().project === gesture.origin &&
        JSON.stringify({ ...gesture.clip, ...gesture.patch }) !== JSON.stringify(gesture.clip))
      useReel.getState().updateClip(gesture.trackId, gesture.clip.id, gesture.patch);
  };
  const up = () => finish(false), cancel = () => finish(true);
  const key = (event: KeyboardEvent) => { if (event.key === "Escape" && drag) { event.preventDefault(); event.stopPropagation(); cancel(); } };
  canvas.addEventListener("pointerdown", down); canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", cancel); canvas.addEventListener("keydown", key);
  return () => { drag = null; canvas.removeEventListener("pointerdown", down); canvas.removeEventListener("pointermove", move);
    canvas.removeEventListener("pointerup", up); canvas.removeEventListener("pointercancel", cancel); canvas.removeEventListener("keydown", key); };
}
