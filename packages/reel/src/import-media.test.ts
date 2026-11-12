import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createReelProject, saveReelAsset } from "@evetry/core/reel-storage";
import { inspectMedia } from "./engine/media-pool";
import { useReel } from "./store/use-reel";
import { importMediaFiles } from "./import-media";

vi.mock("./engine/media-pool", () => ({ inspectMedia: vi.fn() }));
vi.mock("@evetry/core/reel-storage", async importOriginal => ({
  ...await importOriginal<typeof import("@evetry/core/reel-storage")>(),
  saveReelAsset: vi.fn(),
}));

const video = { kind: "video" as const, duration: 3, width: 640, height: 360 };
const audio = { kind: "audio" as const, duration: 2 };
const image = { kind: "image" as const, duration: 1, width: 640, height: 360 };
const files = [new File(["one"], "one.mp4"), new File(["two"], "two.wav"), new File(["three"], "three.png", { type: "image/png" })];
beforeEach(() => {
  vi.resetAllMocks();
  useReel.getState().load(createReelProject());
});

describe("multiple media import", () => {
  it("preserves picker order in the library without modifying the timeline and retains undo/redo", async () => {
    vi.mocked(inspectMedia).mockResolvedValueOnce(video).mockResolvedValueOnce(audio).mockResolvedValueOnce(image);
    const progress = vi.fn(), id = useReel.getState().project!.id;
    expect(await importMediaFiles(id, files, progress)).toEqual([]);
    const project = useReel.getState().project!;
    expect(project.assets.map(asset => asset.name)).toEqual(files.map(file => file.name));
    expect(project.assets[2]).toMatchObject(image);
    expect(project.tracks.flatMap(track => track.clips)).toEqual([]);
    expect(useReel.getState().selectedClipId).toBeNull();
    expect(vi.mocked(saveReelAsset).mock.calls.map(call => call[2])).toEqual(files);
    expect(progress.mock.calls).toEqual([[1, 3], [2, 3], [3, 3]]);
    useReel.getState().undo();
    expect(useReel.getState().project!.assets).toHaveLength(2);
    useReel.getState().redo();
    expect(useReel.getState().project!.assets).toHaveLength(3);
  });

  it("continues after unreadable files and storage failures without adding broken clips", async () => {
    vi.mocked(inspectMedia).mockRejectedValueOnce(new Error("Codec tidak didukung")).mockResolvedValueOnce(audio).mockResolvedValueOnce(image);
    vi.mocked(saveReelAsset).mockRejectedValueOnce(new Error("Penyimpanan penuh")).mockResolvedValueOnce();
    const failures = await importMediaFiles(useReel.getState().project!.id, files, () => {});
    expect(failures).toEqual(["one.mp4: Codec tidak didukung", "two.wav: Penyimpanan penuh"]);
    expect(useReel.getState().project!.assets.map(asset => asset.name)).toEqual(["three.png"]);
    expect(useReel.getState().project!.tracks.flatMap(track => track.clips)).toHaveLength(0);
  });

  it("preserves document changes made while another file is being inspected", async () => {
    vi.mocked(inspectMedia).mockResolvedValueOnce(video).mockImplementationOnce(async () => {
      useReel.getState().updateTitle("Judul diperbarui");
      return audio;
    });
    await importMediaFiles(useReel.getState().project!.id, files.slice(0, 2), () => {});
    expect(useReel.getState().project!.title).toBe("Judul diperbarui");
    expect(useReel.getState().project!.assets).toHaveLength(2);
  });

  it("stops when the active project changes during inspection", async () => {
    const next = createReelProject();
    vi.mocked(inspectMedia).mockImplementationOnce(async () => {
      useReel.getState().load(next);
      return video;
    });
    await importMediaFiles(useReel.getState().project!.id, files, () => {});
    expect(inspectMedia).toHaveBeenCalledTimes(1);
    expect(saveReelAsset).not.toHaveBeenCalled();
    expect(useReel.getState().project!.assets).toEqual([]);
  });

  it("keeps visual imports separate from audio and stores covers with the source", async () => {
    const cover = new Blob(["cover"], { type: "image/webp" });
    vi.mocked(inspectMedia)
      .mockResolvedValueOnce({ ...video, cover })
      .mockResolvedValueOnce(audio)
      .mockResolvedValueOnce({ ...image, cover });
    const id = useReel.getState().project!.id;
    expect(await importMediaFiles(id, files, () => {}, "visual"))
      .toEqual(["two.wav: Impor berkas ini dari tab Audio."]);
    expect(vi.mocked(saveReelAsset).mock.calls.map(call => call.slice(2)))
      .toEqual([[files[0], cover], [files[2], cover]]);
    expect(useReel.getState().project!.assets.map(asset => asset.kind)).toEqual(["video", "image"]);
    expect(useReel.getState().project!.assets[0]).not.toHaveProperty("cover");
  });
});
