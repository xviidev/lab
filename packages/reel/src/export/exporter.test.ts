import { expect, test } from "vitest";
import { audioWindow } from "./audio-mixer";
import { exportFilename, exportReel } from "./exporter";
import {
  defaultReelTransform,
  type ReelClip,
} from "@evetry/core/reel-document";
import { createReelProject } from "@evetry/core/reel-storage";

const clip: ReelClip = {
  id: "clip",
  assetId: "asset",
  start: 2.25,
  in: 1.5,
  duration: 3,
  volume: 0.5,
  transform: defaultReelTransform,
};

test("audio offset follows source trim while intersecting a partial timeline window", () => {
  expect(audioWindow(clip, 2, 3)).toEqual({
    from: 2.25,
    to: 3,
    sourceFrom: 1.5,
    sourceTo: 2.25,
  });
  expect(audioWindow(clip, 4, 5)).toEqual({
    from: 4,
    to: 5,
    sourceFrom: 3.25,
    sourceTo: 4.25,
  });
  expect(audioWindow(clip, 5, 6)).toEqual({
    from: 5,
    to: 5.25,
    sourceFrom: 4.25,
    sourceTo: 4.5,
  });
});
test("adjacent audio chunks share the exact source boundary without overlap", () => {
  const left = audioWindow(clip, 2, 3)!;
  const right = audioWindow(clip, 3, 4)!;
  expect(left.to).toBe(right.from);
  expect(left.sourceTo).toBe(right.sourceFrom);
  expect(audioWindow(clip, 0, 2)).toBeNull();
  expect(audioWindow(clip, 5.25, 6)).toBeNull();
});
test("accelerated export audio maps each window to the matching source range", () => {
  expect(audioWindow({ ...clip, audioRate: 2, duration: 1.5 }, 3, 4)).toEqual({
    from: 3, to: 3.75, sourceFrom: 3, sourceTo: 4.5,
  });
});
test("download names retain the actual container and remove filesystem separators", () => {
  expect(exportFilename("Uji: satu/dua?. ", "mp4")).toBe("Uji- satu-dua-.mp4");
  expect(exportFilename("...", "webm")).toBe("Reel.webm");
});
test("empty timelines fail before opening a decoder or encoder", async () => {
  await expect(
    exportReel(createReelProject(), new AbortController().signal, () => {}),
  ).rejects.toThrow("Tambahkan klip");
});
test("already cancelled exports stop before touching browser media resources", async () => {
  const project = createReelProject();
  project.tracks[0].clips = [clip];
  const controller = new AbortController();
  controller.abort();
  await expect(
    exportReel(project, controller.signal, () => {}),
  ).rejects.toMatchObject({ name: "AbortError" });
});
