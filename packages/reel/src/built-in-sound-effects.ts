import { defaultReelTransform, type ReelProject, type ReelTrack } from "@evetry/core/reel-document";
import { saveReelAsset } from "@evetry/core/reel-storage";
import { inspectMedia } from "./engine/media-pool";
import { useReel } from "./store/use-reel";

const files = import.meta.glob<string>("./assets/sound-effects/*.flac", {
  eager: true, query: "?url", import: "default",
});

export const soundEffects = [
  "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
].map((id, index) => ({
  id,
  number: index + 1,
  title: id.toUpperCase(),
  url: files[`./assets/sound-effects/${id}.flac`],
}));

export type SoundEffect = (typeof soundEffects)[number];
export type ProjectSoundEffect = ReelProject["assets"][number];

export function isBuiltInSoundEffect(projectId: string, assetId: string) {
  return assetId.startsWith(`${projectId}:sound-effect:`);
}

export function isSoundEffectTrack(track: ReelTrack) {
  return track.kind === "audio" && (track.name === "SFX" || track.name === "Efek suara");
}

export async function addSoundEffect(projectId: string, effect: SoundEffect | ProjectSoundEffect) {
  const { project, playhead } = useReel.getState();
  if (project?.id !== projectId) return;

  const assetId = "url" in effect ? `${projectId}:sound-effect:${effect.id}` : effect.id;
  let asset = project.assets.find(item => item.id === assetId);
  if (!asset) {
    if (!("url" in effect)) return;
    const response = await fetch(effect.url);
    if (!response.ok) throw new Error("Efek suara tidak dapat dimuat.");
    const blob = await response.blob();
    const info = await inspectMedia(blob);
    if (info.kind !== "audio") throw new Error("Efek suara tidak dapat dibaca.");
    if (useReel.getState().project?.id !== projectId) return;
    await saveReelAsset(projectId, assetId, blob);
    asset = { id: assetId, kind: "audio", audioRole: "sfx", name: effect.title, duration: info.duration };
  }

  const current = useReel.getState().project;
  if (current?.id !== projectId) return;
  const track: ReelTrack = current.tracks.find(isSoundEffectTrack)
    ?? { id: crypto.randomUUID(), name: "SFX", kind: "audio", hidden: false, muted: false, clips: [] };
  const updated = {
    ...track,
    name: "SFX",
    clips: [...track.clips, {
      id: crypto.randomUUID(), assetId, name: asset.name, start: playhead,
      duration: asset.duration, in: 0, volume: 1, transform: { ...defaultReelTransform },
    }],
  };
  useReel.getState().commit({
    ...current,
    assets: current.assets.some(item => item.id === assetId) ? current.assets : [...current.assets, asset],
    tracks: current.tracks.some(item => item.id === track.id)
      ? current.tracks.map(item => item.id === track.id ? updated : item)
      : [...current.tracks, updated],
  });
}
