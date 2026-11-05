import type { ReelProject } from "@evetry/core/reel-document";

export function canvasFont(family: "Figtree" | "Outfit", weight: number, size: number) {
  return `${weight} ${size}px "${family} Variable", sans-serif`;
}

const fonts = new Map<string, Promise<unknown>>();
const documents = new WeakMap<ReelProject, Promise<void>>();
/** Load the actual local variable faces before either preview or export paints text. */
export function prepareReelFonts(project: ReelProject): Promise<void> {
  const existing = documents.get(project);
  if (existing) return existing;
  const needed = new Set<string>();
  for (const track of project.tracks) for (const clip of track.clips) {
    if (clip.text) needed.add(canvasFont(clip.text.fontFamily ?? "Figtree", clip.text.fontWeight ?? 400, 16));
    if (clip.element?.kind === "composition") for (const node of clip.element.nodes)
      if (node.kind === "text") needed.add(canvasFont(node.fontFamily, node.fontWeight, 16));
  }
  const ready = Promise.all([...needed].map(font => {
    let pending = fonts.get(font);
    if (!pending) {
      pending = document.fonts.load(font).catch(error => { fonts.delete(font); documents.delete(project); throw error; });
      fonts.set(font, pending);
    }
    return pending;
  })).then(() => {});
  documents.set(project, ready); return ready;
}
