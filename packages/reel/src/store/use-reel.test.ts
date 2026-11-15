import { beforeEach, expect, test } from "vitest";
import { createReelProject } from "@evetry/core/reel-storage";
import { clipVideoTime, defaultReelTransform, reelProjectSchema, timelineDuration, type ReelClip } from "@evetry/core/reel-document";
import { editClip } from "../engine/timeline";
import { useReel } from "./use-reel";

beforeEach(() => useReel.getState().load(createReelProject()));

test("speed changes preserve the audio source range and split at source speed", () => {
  const project = createReelProject();
  const track = project.tracks.find(item => item.kind === "audio")!;
  project.assets = [{ id: "source", name: "Audio", kind: "audio", duration: 12 }];
  track.clips = [{ id: "clip", assetId: "source", start: 2, in: 3, duration: 6,
    volume: 1, transform: defaultReelTransform }];
  const state = useReel.getState();
  state.load(project);
  state.updateClip(track.id, "clip", { audioRate: 3 });
  const getClips = () => reelProjectSchema.parse(useReel.getState().project).tracks.find(item => item.id === track.id)!.clips;
  expect(getClips()[0]).toMatchObject({ in: 3, start: 2, duration: 2, audioRate: 3 });
  state.splitClip(track.id, "clip", 3);
  expect(getClips()[1]).toMatchObject({ in: 6, start: 3, duration: 1, audioRate: 3 });
  state.undo();
  state.undo();
  expect(getClips()[0].duration).toBe(6);
  state.redo();
  expect(getClips()[0].duration).toBe(2);
});

test("reversed trim and split keep earlier pictures at the end of the timeline", () => {
  const project = createReelProject();
  const track = project.tracks.find(item => item.kind === "video")!;
  project.assets = [{ id: "source", name: "Video", kind: "video", duration: 9 }];
  const clip = { id: "clip", assetId: "source", start: 0, in: 2, duration: 4,
    volume: 1, transform: defaultReelTransform, reversed: true };
  track.clips = [clip];
  const state = useReel.getState();
  state.load(project);
  expect(clipVideoTime(clip, 0)).toBeLessThan(6);
  expect(clipVideoTime(clip, 1)).toBeCloseTo(5);
  expect(editClip(clip, "left", 1, 9)).toMatchObject({ in: 2, duration: 3 });
  expect(editClip(clip, "right", 3, 9)).toMatchObject({ in: 3, duration: 3 });
  state.splitClip(track.id, "clip", 1);
  const [left, right] = useReel.getState().project!.tracks.find(item => item.id === track.id)!.clips;
  expect(left).toMatchObject({ in: 5, duration: 1, reversed: true });
  expect(right).toMatchObject({ in: 2, duration: 3, reversed: true });
});
test("all five Storyboard cuts overlap once and can be undone together", () => {
  const project = createReelProject();
  const video = project.tracks.find((track) => track.kind === "video")!;
  video.clips = Array.from({ length: 6 }, (_, index): ReelClip => ({
    id: `clip-${index}`, assetId: "video", start: index * 4, duration: 4, in: 0,
    volume: 1, transform: { ...defaultReelTransform },
  }));
  useReel.getState().load(project);
  useReel.getState().setAllTransitions(video.id, { kind: "jump", duration: 0.28 });
  const next = useReel.getState().project!;
  const clips = next.tracks.find((track) => track.id === video.id)!.clips;
  expect(clips.map((clip) => Number(clip.start.toFixed(2)))).toEqual([0, 3.72, 7.44, 11.16, 14.88, 18.6]);
  expect(clips[0].transitionIn).toBeUndefined();
  expect(clips.slice(1).every((clip) => clip.transitionIn?.kind === "jump" && clip.duration === 4)).toBe(true);
  expect(timelineDuration(next)).toBeCloseTo(22.6);
  expect(useReel.getState().past).toHaveLength(1);
  useReel.getState().undo();
  expect(timelineDuration(useReel.getState().project!)).toBe(24);
  useReel.getState().redo();
  useReel.getState().setAllTransitions(video.id, null);
  expect(timelineDuration(useReel.getState().project!)).toBe(24);
});
test("loop playback is a session control and never edits project history or portable data", () => {
  const state = useReel.getState(), project = state.project;
  state.setLooping(true);
  expect(useReel.getState().looping).toBe(true);
  expect(useReel.getState().project).toBe(project);
  expect(useReel.getState().past).toHaveLength(0);
  expect(reelProjectSchema.parse(project)).not.toHaveProperty("looping");
  state.setLooping(false);
});
const element = (): ReelClip => ({ id: crypto.randomUUID(), assetId: null, name: "Bentuk", start: 0, duration: 5, in: 0,
  volume: 1, transform: { ...defaultReelTransform }, element: { kind: "shape", shape: "rectangle", width: 400, height: 200,
    fill: "#ff0000", stroke: "#ffffff", strokeWidth: 0, radius: 12 } });
test("elements survive validation, cloning, layer changes and undo/redo", () => {
  const state = useReel.getState(), clip = element(); state.addElement(clip);
  const track = useReel.getState().project!.tracks.find(item => item.kind === "element")!;
  expect(reelProjectSchema.parse(useReel.getState().project).version).toBe(2);
  state.duplicateClip(track.id, clip.id);
  let clips = useReel.getState().project!.tracks.find(item => item.id === track.id)!.clips;
  const copy = clips[1]!;
  expect(copy.id).not.toBe(clip.id); expect(copy.transform.x).toBe(24);
  state.moveLayer(track.id, copy.id, -1);
  expect(useReel.getState().project!.tracks.find(item => item.id === track.id)!.clips[0]!.id).toBe(copy.id);
  state.undo(); state.undo();
  expect(useReel.getState().project!.tracks.find(item => item.id === track.id)!.clips).toHaveLength(1);
  state.redo();
  clips = useReel.getState().project!.tracks.find(item => item.id === track.id)!.clips;
  expect(clips).toHaveLength(2);
});
test("image elements are not clamped to their still-image asset duration", () => {
  const state = useReel.getState();
  const clip = { ...element(), assetId: "image", element: { kind: "image" as const, width: 300, height: 200 } };
  state.addElement(clip, { id: "image", name: "Photo", kind: "image", duration: 0, width: 300, height: 200 });
  const track = useReel.getState().project!.tracks.find(item => item.kind === "element")!;
  state.updateClip(track.id, clip.id, { duration: 10 });
  expect(useReel.getState().project!.tracks.find(item => item.id === track.id)!.clips[0]!.duration).toBe(10);
});
