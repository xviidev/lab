import { expect, test } from "vitest";
import { defaultReelTransform, type ReelClip } from "@evetry/core/reel-document";
import { snapClip } from "./timeline";

const clip: ReelClip = { id: "overlay", assetId: null, start: 0, duration: 1.5, in: 0, volume: 1, transform: { ...defaultReelTransform } };
const options = { clip, mode: "move" as const, points: [{ time: 2, priority: 0 }, { time: 4, priority: 0 }], zoom: 60, fps: 30 };
test("either edge latches to video boundaries without changing duration", () => {
  expect(snapClip({ ...options, target: 1.9 }).clip).toMatchObject({ start: 2, duration: 1.5 });
  const tail = snapClip({ ...options, target: 2.4 });
  expect(tail.clip.start).toBe(2.5); expect(tail.snap).toEqual({ time: 4, offset: 1.5 });
});
test("a latched edge resists jitter until the wider release radius, with pixel thresholds at every zoom", () => {
  for (const zoom of [20, 60, 160]) {
    const acquired = snapClip({ ...options, zoom, target: 2 - 7 / zoom });
    expect(acquired.snap?.time).toBe(2);
    expect(snapClip({ ...options, zoom, target: 2 + 14 / zoom, held: acquired.snap }).clip.start).toBe(2);
    expect(snapClip({ ...options, zoom, target: 2 + 18 / zoom, held: acquired.snap }).snap).toBeNull();
  }
});
test("Alt bypasses the latch and video boundaries win equal-distance ties", () => {
  const held = { time: 2, offset: 0 };
  expect(snapClip({ ...options, target: 2.1, held, disabled: true })).toMatchObject({ clip: { start: 2.1 }, snap: null });
  const result = snapClip({ ...options, target: 2, points: [{ time: 1.9, priority: 1 }, { time: 2.1, priority: 0 }] });
  expect(result.snap?.time).toBe(2.1);
});
test("trimming respects media source limits and never reports an unreachable snap", () => {
  const media = { ...clip, assetId: "video", in: 1, start: 2, duration: 2 };
  expect(snapClip({ ...options, clip: media, mode: "right", target: 5, sourceDuration: 3, points: [{ time: 5, priority: 0 }] }).snap).toBeNull();
  expect(snapClip({ ...options, clip: { ...clip, start: 2 }, mode: "left", target: 1.98 }).clip).toMatchObject({ start: 2 });
  const visual = snapClip({ ...options, clip: { ...clip, start: 2 }, mode: "left", target: 0.05, points: [{ time: 0, priority: 0 }] });
  expect(visual.clip).toMatchObject({ start: 0, in: 0, duration: 3.5 }); expect(visual.snap?.time).toBe(0);
});
