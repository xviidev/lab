import { beforeEach, expect, test, vi } from "vitest";

const support = vi.hoisted(() => ({ video: vi.fn(), audio: vi.fn() }));
vi.mock("mediabunny", () => ({ canEncodeVideo: support.video, canEncodeAudio: support.audio }));
import { selectExportFormat } from "./select-format";

const video = { width: 320, height: 180, frameRate: 30 };
const audio = { sampleRate: 48000, numberOfChannels: 2 };
beforeEach(() => {
  support.video.mockReset().mockResolvedValue(false);
  support.audio.mockReset().mockResolvedValue(false);
});
const select = (hasAudio = true, signal = new AbortController().signal) =>
  selectExportFormat(video, audio, hasAudio, signal);

test("MP4 requires support for both the requested video and audio configurations", async () => {
  support.video.mockResolvedValue(true); support.audio.mockResolvedValue(true);
  expect(await select()).toBe("mp4");
  expect(support.video.mock.calls).toEqual([["avc", video]]);
  expect(support.audio.mock.calls).toEqual([["aac", audio]]);
});

test.each(["missing H264", "missing AAC", "unsupported H264 configuration"])("WebM fallback: %s", async reason => {
  support.video.mockImplementation(async codec => {
    if (codec === "avc" && reason === "unsupported H264 configuration")
      throw new DOMException("Unsupported configuration", "NotSupportedError");
    return codec === "vp9" || reason === "missing AAC";
  });
  support.audio.mockImplementation(async codec => codec === "opus");
  expect(await select()).toBe("webm");
  expect(support.video).toHaveBeenLastCalledWith("vp9", video);
  expect(support.audio).toHaveBeenLastCalledWith("opus", audio);
});

test("silent projects do not require or query audio encoders", async () => {
  support.video.mockResolvedValue(true);
  expect(await select(false)).toBe("mp4");
  expect(support.audio).not.toHaveBeenCalled();
});

test("missing encoders produces the compatibility error before rendering starts", async () => {
  await expect(select()).rejects.toThrow("tidak menyediakan encoder MP4 atau WebM");
  expect(support.audio).not.toHaveBeenCalled();
});

test("WebM video alone cannot satisfy an export that contains audio", async () => {
  support.video.mockResolvedValue(true);
  await expect(select()).rejects.toThrow("tidak menyediakan encoder");
  expect(support.audio.mock.calls).toEqual([["aac", audio], ["opus", audio]]);
});

test("permission and configuration failures remain visible instead of masquerading as absent codecs", async () => {
  const error = new DOMException("Access denied", "SecurityError");
  support.video.mockRejectedValue(error);
  await expect(select()).rejects.toBe(error);
  expect(support.video).toHaveBeenCalledOnce();
});

test("cancellation during a codec probe prevents fallback and returns AbortError", async () => {
  let resolve!: (value: boolean) => void;
  support.video.mockImplementation(() => new Promise<boolean>(done => { resolve = done; }));
  const controller = new AbortController();
  const pending = select(true, controller.signal);
  controller.abort(); resolve(false);
  await expect(pending).rejects.toMatchObject({ name: "AbortError" });
  expect(support.video).toHaveBeenCalledOnce();
  expect(support.audio).not.toHaveBeenCalled();
});
