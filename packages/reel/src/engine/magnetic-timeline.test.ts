import { expect, test } from "vitest";
import { createReelProject } from "@evetry/core/reel-storage";
import { defaultReelTransform, type ReelClip } from "@evetry/core/reel-document";
import { magneticProject, reorderVideo, sequenceVideo } from "./magnetic-timeline";
import { useReel } from "../store/use-reel";

const clip = (id: string, start = 0): ReelClip => ({ id, start, assetId: "source", in: 0, duration: 2, volume: 1, transform: { ...defaultReelTransform } });
test("magnetic load closes legacy gaps and arbitrary overlaps only on video tracks", () => {
  const project = createReelProject();
  project.tracks[0]!.clips = [clip("b", 30), clip("a", 10), clip("c", 31)];
  project.tracks[2]!.clips = [clip("audio", 12)];
  const next = magneticProject(project);
  expect(next.tracks[0]!.clips.map(item => [item.id, item.start])).toEqual([["a", 0], ["b", 2], ["c", 4]]);
  expect(next.tracks[2]!.clips[0]!.start).toBe(12);
  expect(project.tracks[0]!.clips[0]!.start).toBe(30);
});
test("transition overlap stays bounded when trimming, splitting and reordering", () => {
  const clips = [clip("a"), { ...clip("b"), transitionIn: { kind: "fade" as const, duration: 3 } }, clip("c")];
  const sequenced = sequenceVideo(clips);
  expect(sequenced.map(item => item.start)).toEqual([0, 1, 3]);
  sequenced[0]!.duration = 0.2;
  expect(sequenceVideo(sequenced)[1]!.transitionIn?.duration).toBe(0.1);
  const track = { ...createReelProject().tracks[0]!, clips: sequenced };
  const reordered = reorderVideo(track, "b", 0);
  expect(reordered.clips.map(item => item.id)).toEqual(["b", "a", "c"]);
  expect(reordered.clips[0]!.transitionIn).toBeUndefined();
  expect(reordered.clips.map(item => item.start)).toEqual([0, 2, 2.2]);
});
test("trim, delete and reorder ripple in one undo entry and preserve source ranges", () => {
  const project = createReelProject(), track = project.tracks[0]!;
  track.clips = [clip("a"), clip("b", 2), clip("c", 4)];
  useReel.getState().load(project);
  const state = useReel.getState;
  state().updateClip(track.id, "a", { duration: 1 });
  expect(state().project!.tracks[0]!.clips.map(item => item.start)).toEqual([0, 1, 3]);
  state().removeClip(track.id, "b");
  expect(state().project!.tracks[0]!.clips.map(item => item.start)).toEqual([0, 1]);
  state().reorderVideo(track.id, "c", 0);
  expect(state().project!.tracks[0]!.clips.map(item => [item.id, item.start, item.in])).toEqual([["c", 0, 0], ["a", 2, 0]]);
  expect(state().past).toHaveLength(3);
  state().undo();
  expect(state().project!.tracks[0]!.clips.map(item => item.id)).toEqual(["a", "c"]);
  state().redo();
  expect(state().project!.tracks[0]!.clips.map(item => item.id)).toEqual(["c", "a"]);
});
