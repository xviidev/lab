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
      useReel.getState().commit({ ...current, assets: [...current.assets, asset] });
    } catch (error) {
      failures.push(`${file.name}: ${error instanceof Error ? error.message : "Impor gagal. Periksa ruang penyimpanan perangkat."}`);
    }
  }
  return failures;
}
