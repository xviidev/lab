import { test } from "vitest";
import assert from "node:assert/strict";
import {
  MIN_CLIP_SECONDS,
  clampClip,
  clipAt,
  reelProjectSchema,
  reelTextSchema,
  timelineDuration,
  trackEnd,
  type ReelClip,
  type ReelProject,
  type ReelTrack,
} from "./reel-document";

function clip(overrides: Partial<ReelClip> = {}): ReelClip {
  return {
    id: "c1",
    assetId: "a1",
    start: 0,
    duration: 2,
    in: 0,
    volume: 1,
    transform: { x: 0, y: 0, scale: 1, rotation: 0, opacity: 1 },
    ...overrides,
  };
}

function track(overrides: Partial<ReelTrack> = {}): ReelTrack {
  return {
    id: "t1",
    kind: "video",
    name: "Video",
    muted: false,
    hidden: false,
    clips: [clip()],
    ...overrides,
  };
}

function project(tracks: ReelTrack[]): ReelProject {
  return {
    version: 2,
    id: "11111111-1111-4111-8111-111111111111",
    title: "Uji",
    width: 1080,
    height: 1920,
    fps: 30,
    updatedAt: 0,
    assets: [],
    tracks,
  };
}

test("text outlines survive validation and remain optional for older clips", () => {
  const text = { value: "Dua\nbaris", fontSize: 32, color: "#ffffff", align: "center" };
  const outlined = { ...text, stroke: "#123456", strokeWidth: 3 };
  assert.deepEqual(reelTextSchema.parse(text), text);
  assert.deepEqual(reelTextSchema.parse(outlined), outlined);
  assert.equal(reelTextSchema.safeParse({ ...outlined, strokeWidth: -1 }).success, false);
  assert.equal(reelTextSchema.safeParse({ ...outlined, stroke: "invalid" }).success, false);
});

test("trackEnd uses the furthest clip end", () => {
  const value = track({
    clips: [
      clip({ id: "a", start: 0, duration: 2 }),
      clip({ id: "b", start: 5, duration: 1.5 }),
    ],
  });
  assert.equal(trackEnd(value), 6.5);
});

test("timelineDuration is the longest track", () => {
  const value = project([
    track({ id: "t1", clips: [clip({ start: 0, duration: 3 })] }),
    track({ id: "t2", clips: [clip({ start: 2, duration: 6 })] }),
  ]);
  assert.equal(timelineDuration(value), 8);
});

test("hidden and muted tracks still count toward duration", () => {
  const value = project([
    track({ id: "t1", clips: [clip({ duration: 2 })] }),
    track({
      id: "t2",
      hidden: true,
      muted: true,
      clips: [clip({ id: "c2", start: 10, duration: 4 })],
    }),
  ]);
  assert.equal(timelineDuration(value), 14);
});

test("timelineDuration is zero without clips", () => {
  assert.equal(timelineDuration(project([track({ clips: [] })])), 0);
});

test("clampClip keeps a clip inside its source duration", () => {
  const result = clampClip(clip({ in: 1.5, duration: 10 }), 3);
  assert.equal(result.in, 1.5);
  assert.equal(result.duration, 1.5);
});

test("clampClip never returns a zero length clip", () => {
  const result = clampClip(clip({ in: 5, duration: 1 }), 5);
  assert.ok(result.duration >= MIN_CLIP_SECONDS);
});

test("clampClip normalises negative values and volume", () => {
  const result = clampClip(clip({ start: -4, volume: 3 }));
  assert.equal(result.start, 0);
  assert.equal(result.volume, 1);
});

test("clampClip leaves duration alone when the source is unknown", () => {
  const result = clampClip(clip({ duration: 12 }));
  assert.equal(result.duration, 12);
});

test("clipAt picks the clip covering the time", () => {
  const value = track({
    clips: [
      clip({ id: "a", start: 0, duration: 2 }),
      clip({ id: "b", start: 2, duration: 2 }),
    ],
  });
  assert.equal(clipAt(value, 0)?.id, "a");
  assert.equal(clipAt(value, 2)?.id, "b");
  assert.equal(clipAt(value, 1.999)?.id, "a");
});

test("clipAt returns null in a gap or past the end", () => {
  const value = track({
    clips: [
      clip({ id: "a", start: 0, duration: 1 }),
      clip({ id: "b", start: 3, duration: 1 }),
    ],
  });
  assert.equal(clipAt(value, 2), null);
  assert.equal(clipAt(value, 4), null);
});

test("reelProjectSchema accepts a valid document", () => {
  assert.doesNotThrow(() => reelProjectSchema.parse(project([track()])));
});

test("reelProjectSchema rejects a non positive clip duration", () => {
  const invalid = project([track({ clips: [clip({ duration: 0 })] })]);
  assert.throws(() => reelProjectSchema.parse(invalid));
});

test("reelProjectSchema rejects an unsupported frame rate", () => {
  const invalid = { ...project([track()]), fps: 25 };
  assert.throws(() => reelProjectSchema.parse(invalid));
});

test("reelProjectSchema rejects a text clip with an invalid colour", () => {
  const invalid = project([
    track({
      kind: "text",
      clips: [
        clip({
          assetId: null,
          text: { value: "Halo", fontSize: 48, color: "red", align: "center" },
        }),
      ],
    }),
  ]);
  assert.throws(() => reelProjectSchema.parse(invalid));
});
