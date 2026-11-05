import { describe, expect, it, afterEach, vi } from "vitest";
import { editClip, snapTime } from "./timeline";
import {
  defaultReelTransform,
  type ReelClip,
} from "@evetry/core/reel-document";
import { createReelProject } from "@evetry/core/reel-storage";
import { useReel } from "../store/use-reel";
import { PlaybackClock } from "./clock";
const clip: ReelClip = {
  id: "clip",
  assetId: "asset",
  start: 2,
  in: 1,
  duration: 4,
  volume: 1,
  transform: defaultReelTransform,
};
afterEach(() => vi.unstubAllGlobals());
describe("timeline editing", () => {
  it("snaps near boundaries and otherwise quantizes to frame", () => {
    expect(snapTime(2.03, [0, 2, 6], 0.1, 30)).toBe(2);
    expect(snapTime(2.26, [0, 2], 0.1, 30)).toBeCloseTo(2.26666667);
  });
  it("left trim preserves the source end and cannot reveal before source zero", () => {
    const result = editClip(clip, "left", 0);
    expect(result).toMatchObject({ start: 1, in: 0, duration: 5 });
    expect(result.in + result.duration).toBe(clip.in + clip.duration);
  });
  it("right trim stops at source end and cannot erase clip", () => {
    expect(editClip(clip, "right", 20, 7).duration).toBe(6);
    expect(editClip(clip, "right", 0, 7).duration).toBeGreaterThan(0);
  });
  it("clamps edits against source duration, and split/undo/redo preserve offsets", () => {
    const project = createReelProject();
    project.assets = [
      { id: "asset", name: "Video", kind: "video", duration: 7 },
    ];
    project.tracks[0].clips = [clip];
    const store = useReel.getState;
    store().load(project);
    store().updateClip(project.tracks[0].id, "clip", { duration: 20 });
    expect(store().project!.tracks[0].clips[0].duration).toBe(6);
    store().splitClip(project.tracks[0].id, "clip", 4);
    expect(
      store().project!.tracks[0].clips.map((c) => [c.start, c.in, c.duration]),
    ).toEqual([
      [0, 1, 4],
      [4, 5, 2],
    ]);
    store().undo();
    expect(store().project!.tracks[0].clips).toHaveLength(1);
    store().redo();
    expect(store().project!.tracks[0].clips).toHaveLength(2);
  });
  it("clock uses elapsed time rather than number of frames, seeks and stops at end", () => {
    let callback: FrameRequestCallback = () => {};
    let now = 0;
    vi.stubGlobal("performance", { now: () => now });
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
      callback = cb;
      return 1;
    });
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
    const tick = vi.fn();
    const clock = new PlaybackClock(tick, () => 10);
    clock.play(2);
    now = 1500;
    callback(now);
    expect(tick).toHaveBeenLastCalledWith(3.5, false);
    clock.seek(8);
    now = 4500;
    callback(now);
    expect(tick).toHaveBeenLastCalledWith(10, true);
    clock.pause();
    expect(cancelAnimationFrame).toHaveBeenCalled();
  });
});
