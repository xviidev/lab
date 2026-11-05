import { expect, test } from "vitest";
import { previewStreams } from "./preview-plan";
import type { ReelProject } from "@evetry/core/reel-document";

test("contiguous cuts share a stream while gaps, source jumps, overlaps and tracks remain independent", () => {
  const clip = (id: string, start: number, input: number, assetId = "source") =>
    ({ id, start, in: input, duration: 1, assetId });
  const project = { tracks: [
    { kind: "video", clips: [clip("b", 1, 1), clip("a", 0, 0), clip("c", 2, 2),
      clip("jump", 3, 7), clip("gap", 5, 8), clip("overlap", 5.5, 8.5),
      clip("other", 6.5, 9.5, "different")] },
    { kind: "video", clips: [clip("layer", 0, 0)] },
    { kind: "video", hidden: true, clips: [clip("hidden", 0, 0)] },
  ] } as unknown as ReelProject;
  const streams = previewStreams(project);
  expect([...streams.entries()]).toEqual([
    ["a", "a"], ["b", "a"], ["c", "a"], ["jump", "jump"],
    ["gap", "gap"], ["overlap", "overlap"], ["other", "other"], ["layer", "layer"],
  ]);
});
