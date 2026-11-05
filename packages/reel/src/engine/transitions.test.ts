import { expect, test } from "vitest";
import { createReelProject } from "@evetry/core/reel-storage";
import { defaultReelTransform, type ReelClip } from "@evetry/core/reel-document";
import { applyTransition, incomingTransition, transitionProgress, audioTransitionGain } from "./transitions";

function fixture() {
  const project = createReelProject(), track = project.tracks[0]!;
  track.clips = Array.from({ length: 3 }, (_, i): ReelClip => ({ id: String(i), assetId: "video", start: i * 2,
    duration: 2, in: i * 2, volume: 1, transform: { ...defaultReelTransform } }));
  return { project, track };
}
test("applying a transition overlaps the cut and ripples following clips atomically", () => {
  const { project, track } = fixture();
  const next = applyTransition(project, track.id, "1", { kind: "fade", duration: 0.5 });
  expect(next.tracks[0]!.clips.map(clip => clip.start)).toEqual([0, 1.5, 3.5]);
  expect(project.tracks[0]!.clips[1]!.start).toBe(2);
  const back = applyTransition(next, track.id, "1", null);
  expect(back.tracks[0]!.clips.map(clip => clip.start)).toEqual([0, 2, 4]);
  expect(back.tracks[0]!.clips[1]!.transitionIn).toBeUndefined();
});
test("crossfade audio gains are complementary and the image fade follows the same overlap", () => {
  const { project, track } = fixture();
  const next = applyTransition(project, track.id, "1", { kind: "fade", duration: 0.5 }).tracks[0]!;
  expect(incomingTransition(next, next.clips[1]!)?.duration).toBe(0.5);
  for (const [time, progress] of [[1.5, 0], [1.75, 0.5], [1.99, 0.98]] as const) {
    expect(transitionProgress(next, next.clips[1]!, time)).toBeCloseTo(progress);
    expect(audioTransitionGain(next, next.clips[0]!, time) + audioTransitionGain(next, next.clips[1]!, time)).toBeCloseTo(1);
  }
});
test("short clips limit overlap and a gap disables a moved transition", () => {
  const { project, track } = fixture();
  track.clips[1]!.duration = 0.2;
  const next = applyTransition(project, track.id, "1", { kind: "wipe", duration: 3 });
  expect(next.tracks[0]!.clips[1]!.transitionIn?.duration).toBeCloseTo(0.1);
  next.tracks[0]!.clips[1]!.start = 10;
  expect(incomingTransition(next.tracks[0]!, next.tracks[0]!.clips[1]!)).toBeNull();
  expect(applyTransition(project, track.id, "0", { kind: "fade", duration: 0.5 })).toBe(project);
});
