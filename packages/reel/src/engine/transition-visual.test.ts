import { expect, test } from "vitest";
import { existsSync } from "node:fs";
import { REEL_TRANSITION_KINDS, reelTransitionSchema } from "@evetry/core/reel-document";
import { transitionPresets, defaultTransitionDuration, jumpPose } from "./transition-visual";
import { applyTransition, audioTransitionGain } from "./transitions";
import { createReelProject } from "@evetry/core/reel-storage";
import { defaultReelTransform } from "@evetry/core/reel-document";

test("every supported transition has a real local GIF, still poster and unique UI entry", () => {
  expect(transitionPresets[0]?.id).toBe("jump");
  expect(transitionPresets.map(item => item.id).filter(id => id !== "none").sort()).toEqual([...REEL_TRANSITION_KINDS].sort());
  for (const { id } of transitionPresets) for (const extension of ["gif", "webp"])
    expect(existsSync(new URL(`../assets/transitions/${id}.${extension}`, import.meta.url))).toBe(true);
});
test("quick transitions start with a short duration instead of inheriting a slow dissolve", () => {
  expect(defaultTransitionDuration("jump")).toBe(0.28);
  expect(defaultTransitionDuration("snap-zoom")).toBe(0.14);
  expect(defaultTransitionDuration("whip")).toBe(0.16);
  expect(defaultTransitionDuration("fade")).toBe(0.5);
});
test("jump has smooth endpoints, a small single hop and enough overscan without a scale cusp", () => {
  expect(jumpPose(0).opacity).toBe(0); expect(jumpPose(1).opacity).toBe(1);
  expect(jumpPose(1).scale).toBe(1); expect(jumpPose(1).y).toBeCloseTo(0);
  expect(jumpPose(.5).opacity).toBeCloseTo(.5);
  expect(jumpPose(.001).opacity).toBeLessThan(.00001);
  expect(1 - jumpPose(.999).opacity).toBeLessThan(.00001);
  for (let i = 0; i <= 100; i++) {
    const pose = jumpPose(i / 100);
    expect(Math.abs(pose.y)).toBeLessThanOrEqual(.018 + 1e-10);
    expect(pose.scale).toBeGreaterThanOrEqual(1 + 2 * Math.abs(pose.y) - 1e-10);
  }
});
test("all transition types validate, ripple without gaps and share complementary audio envelopes", () => {
  const project = createReelProject(), track = project.tracks[0]!;
  track.clips = [0, 1].map(i => ({ id: String(i), assetId: "video", start: i * 2, duration: 2, in: 0, volume: 1, transform: { ...defaultReelTransform } }));
  for (const kind of REEL_TRANSITION_KINDS) {
    const transition = reelTransitionSchema.parse({ kind, duration: 0.5 });
    const next = applyTransition(project, track.id, "1", transition).tracks[0]!;
    expect(next.clips[1]!.start).toBe(1.5);
    expect(audioTransitionGain(next, next.clips[0]!, 1.75)).toBeCloseTo(0.5);
    expect(audioTransitionGain(next, next.clips[1]!, 1.75)).toBeCloseTo(0.5);
  }
});
