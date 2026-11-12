import { saveReelAsset } from "@evetry/core/reel-storage";
import { inspectMedia } from "./engine/media-pool";
import { useReel } from "./store/use-reel";

/** Import in picker order, with one decoder at a time and one undo step per file. */
export async function importMediaFiles(
  projectId: string,
  files: readonly File[],
  onProgress: (current: number, total: number) => void,
  source?: "visual" | "audio" | "sfx",
) {
  const failures: string[] = [];
  for (const [index, file] of files.entries()) {
    if (useReel.getState().project?.id !== projectId) break;
    onProgress(index + 1, files.length);
    try {
      const { cover, ...info } = await inspectMedia(file);
      if (useReel.getState().project?.id !== projectId) break;
      if (source === "visual" && info.kind === "audio")
        throw new Error("Impor berkas ini dari tab Audio.");
      if ((source === "audio" || source === "sfx") && info.kind !== "audio")
        throw new Error("Impor gambar atau video dari tab Media.");
      const asset = {
        id: crypto.randomUUID(), name: file.name.slice(0, 300), ...info,
        ...(source === "sfx" ? { audioRole: "sfx" as const } : {}),
      };
      await saveReelAsset(projectId, asset.id, file, cover);
      const current = useReel.getState().project;
      if (!current || current.id !== projectId) break;
      useReel.getState().commit({ ...current, assets: [...current.assets, asset] });
    } catch (error) {
      failures.push(`${file.name}: ${error instanceof Error ? error.message : "Impor gagal. Periksa ruang penyimpanan perangkat."}`);
    }
  }
  return failures;
}
