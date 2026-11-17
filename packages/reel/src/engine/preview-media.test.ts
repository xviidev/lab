import { expect, test, vi } from "vitest";
import type { ReelProject } from "@evetry/core/reel-document";
import { PreviewMediaPool } from "./preview-media";
import { FrameCursor } from "@evetry/core/video/frame-cursor";
import type { WrappedCanvas } from "mediabunny";

test("prewarming contiguous short cuts preserves the active source time and warms only the earliest future cut", async () => {
  const pool = new PreviewMediaPool();
  const frames = vi.spyOn(pool, "getVideoFrame").mockResolvedValue(null);
  const project = { tracks: [{ kind: "video", clips: [
    { id: "b", assetId: "source", start: 1.1, duration: 0.1, in: 0.1 },
    { id: "a", assetId: "source", start: 1, duration: 0.1, in: 0 },
    { id: "c", assetId: "source", start: 1.2, duration: 0.1, in: 0.2 },
  ] }] } as unknown as ReelProject;
  await pool.prepare(project, 0.9);
  expect(frames.mock.calls).toEqual([["a", "source", 0]]);
  frames.mockClear();
  await pool.prepare(project, 1.05);
  expect(frames).toHaveBeenCalledOnce();
  expect(frames.mock.calls[0]![0]).toBe("a");
  expect(frames.mock.calls[0]![2]).toBeCloseTo(0.05);
  pool.dispose();
});

test("an unreadable cached preview falls back once to the original decoder", async () => {
  const pool = new PreviewMediaPool();
  const cursor = new FrameCursor<WrappedCanvas>(async function* () {
    yield { timestamp: 0, duration: 1, canvas: { width: 960, height: 540 } } as WrappedCanvas;
  });
  const factory = vi.spyOn(pool as unknown as {
    createCursor: (id: string) => Promise<FrameCursor<WrappedCanvas> | null>;
  }, "createCursor").mockRejectedValueOnce(new Error("Unsupported cached codec")).mockResolvedValue(cursor);
  expect((await pool.getVideoFrame("clip", "asset", 0))?.displayWidth).toBe(960);
  expect(factory).toHaveBeenCalledTimes(2);
  pool.dispose();
});

test("failure in both cached and original decoding remains visible without infinite retries", async () => {
  const pool = new PreviewMediaPool();
  const factory = vi.spyOn(pool as unknown as {
    createCursor: (id: string) => Promise<FrameCursor<WrappedCanvas> | null>;
  }, "createCursor").mockRejectedValue(new Error("Source unavailable"));
  await expect(pool.getVideoFrame("clip", "asset", 0)).rejects.toThrow("Source unavailable");
  expect(factory).toHaveBeenCalledTimes(2);
  pool.dispose();
});

test("closing the preview while a cached source is opening cannot start fallback decoding", async () => {
  let reject!: (error: Error) => void;
  const pool = new PreviewMediaPool();
  const factory = vi.spyOn(pool as unknown as {
    createCursor: (id: string) => Promise<FrameCursor<WrappedCanvas> | null>;
  }, "createCursor").mockImplementation(() => new Promise((_resolve, fail) => { reject = fail; }));
  const frame = pool.getVideoFrame("clip", "asset", 0);
  pool.dispose();
  reject(new Error("Decoder closed"));
  expect(await frame).toBeNull();
  expect(factory).toHaveBeenCalledOnce();
  expect(await pool.getVideoFrame("clip", "asset", 1)).toBeNull();
});

test("image media on the video track uses the image decoder, including during overlap", async () => {
  const pool = new PreviewMediaPool();
  const video = vi.spyOn(pool, "getVideoFrame").mockResolvedValue(null);
  const image = vi.spyOn(pool, "getImageFrame").mockResolvedValue({
    displayWidth: 640, displayHeight: 360, draw: vi.fn(), close: vi.fn(),
  });
  const project = {
    assets: [{ id: "photo", name: "Photo", kind: "image", duration: 1 }],
    tracks: [{ kind: "video", clips: [
      { id: "video", assetId: "source", start: 0, duration: 2, in: 0 },
      { id: "image", assetId: "photo", start: 1.75, duration: 1, in: 0 },
    ] }],
  } as unknown as ReelProject;
  await pool.prepare(project, 1.8);
  expect(image).toHaveBeenCalledExactlyOnceWith("photo");
  expect(video).toHaveBeenCalledExactlyOnceWith("video", "source", 1.8);
  pool.dispose();
});
