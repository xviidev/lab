import { beforeEach, expect, test } from "vitest";
import { createReelProject } from "@evetry/core/reel-storage";
import { defaultReelTransform, reelProjectSchema, type ReelClip } from "@evetry/core/reel-document";
import { useReel } from "./use-reel";

beforeEach(() => useReel.getState().load(createReelProject()));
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
