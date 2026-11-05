import { defaultReelTransform, trackEnd, type ReelClip } from "@evetry/core/reel-document";
import { saveReelAsset } from "@evetry/core/reel-storage";
import { inspectMedia } from "./engine/media-pool";
import { useReel } from "./store/use-reel";

/** Import in picker order, with one decoder at a time and one undo step per file. */
export async function importMediaFiles(
  projectId: string,
  files: readonly File[],
  onProgress: (current: number, total: number) => void,
) {
  const failures: string[] = [];
  for (const [index, file] of files.entries()) {
    if (useReel.getState().project?.id !== projectId) break;
    onProgress(index + 1, files.length);
    try {
      const info = await inspectMedia(file);
      if (useReel.getState().project?.id !== projectId) break;
      const asset = { id: crypto.randomUUID(), name: file.name.slice(0, 300), ...info };
      await saveReelAsset(projectId, asset.id, file);
      const current = useReel.getState().project;
      if (!current || current.id !== projectId) break;
      const target = current.tracks.find(track => track.kind === info.kind);
      if (!target) throw new Error("Track media tidak tersedia.");
      const clip: ReelClip = {
        id: crypto.randomUUID(), assetId: asset.id, start: trackEnd(target),
        duration: info.duration, in: 0, volume: 1, transform: { ...defaultReelTransform },
      };
      useReel.getState().commit({
        ...current,
        assets: [...current.assets, asset],
        tracks: current.tracks.map(track => track.id === target.id
          ? { ...track, clips: [...track.clips, clip] } : track),
      });
      useReel.getState().setSelectedClip(clip.id);
    } catch (error) {
      failures.push(`${file.name}: ${error instanceof Error ? error.message : "Impor gagal. Periksa ruang penyimpanan perangkat."}`);
    }
  }
  return failures;
}
