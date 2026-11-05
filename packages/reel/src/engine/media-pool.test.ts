import { afterEach, expect, test, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  load: vi.fn(async () => new Blob(["media"])),
  inputs: [] as { dispose: ReturnType<typeof vi.fn> }[],
  audio: null as null | { canDecode: () => Promise<boolean> },
}));
vi.mock("@evetry/core/reel-storage", () => ({ loadReelAsset: mocks.load }));
vi.mock("mediabunny", () => ({
  ALL_FORMATS: [],
  BlobSource: class {},
  VideoSampleSink: class {},
  Input: class {
    dispose = vi.fn();
    constructor() { mocks.inputs.push(this); }
    async getPrimaryVideoTrack() { return null; }
    async getPrimaryAudioTrack() { return mocks.audio; }
    async computeDuration() { return 3; }
  },
}));
import { MediaPool, inspectMedia } from "./media-pool";

afterEach(() => { vi.restoreAllMocks(); mocks.inputs.length = 0; mocks.load.mockClear(); mocks.audio = null; });

test("preview retention releases visited inputs and URLs, reopening them only when needed", async () => {
  const revoke = vi.spyOn(URL, "revokeObjectURL");
  const pool = new MediaPool();
  const first = await pool.get("a");
  expect(await pool.get("a")).toBe(first);
  const second = await pool.get("b");
  pool.retain(new Set(["b"]));
  await Promise.resolve();
  expect(first.input.dispose).toHaveBeenCalledOnce();
  expect(second.input.dispose).not.toHaveBeenCalled();
  expect(revoke).toHaveBeenCalledWith(first.url);
  expect(await pool.get("a")).not.toBe(first);
  pool.dispose();
  await Promise.resolve();
  expect(mocks.inputs.every(input => input.dispose.mock.calls.length === 1)).toBe(true);
  await expect(pool.get("c")).rejects.toThrow("Preview ditutup.");
});

test("an input retired during loading is disposed when it becomes available", async () => {
  let resolve!: (blob: Blob) => void;
  mocks.load.mockImplementationOnce(() => new Promise<Blob>(done => { resolve = done; }));
  const pool = new MediaPool();
  const loading = pool.get("a");
  pool.retain(new Set());
  resolve(new Blob(["media"]));
  const entry = await loading;
  await Promise.resolve();
  expect(entry.input.dispose).toHaveBeenCalledOnce();
  pool.dispose();
});

test.each([false, "unsupported"])("unreadable audio-only imports fail before being added: %s", async result => {
  mocks.audio = { canDecode: async () => {
    if (result === "unsupported") throw new DOMException("Unsupported codec", "NotSupportedError");
    return false;
  } };
  await expect(inspectMedia(new Blob(["audio"])) ).rejects.toThrow("Codec audio tidak didukung");
  expect(mocks.inputs[0]?.dispose).toHaveBeenCalledOnce();
});

test("supported audio-only media retains its duration and closes the inspection input", async () => {
  mocks.audio = { canDecode: async () => true };
  expect(await inspectMedia(new Blob(["audio"])) ).toEqual({ kind: "audio", duration: 3 });
  expect(mocks.inputs[0]?.dispose).toHaveBeenCalledOnce();
});
