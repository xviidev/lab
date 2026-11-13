import { describe, expect, it } from "vitest";
import { buildFrameInterpolationVideoPrompt } from "./frame-interpolation";

describe("buildFrameInterpolationVideoPrompt", () => {
  it("generates strict anti-floating and anti-phantom rules for keyframe interpolation", () => {
    const prompt = buildFrameInterpolationVideoPrompt({
      seconds: 5,
      ratio: "9:16",
      motionDescription: "Slight tilt showing phone-case buttons",
      subjectContext: "Phone case held in hand",
    });

    expect(prompt).toContain("single 5-second video clip");
    expect(prompt).toContain("aspect ratio 9:16");
    expect(prompt).toContain("START FRAME");
    expect(prompt).toContain("END FRAME");
    expect(prompt).toContain("STRICT PHYSICAL REALISM & NO FLOATING OBJECTS");
    expect(prompt).toContain("NO PHANTOM ELEMENTS & VISUAL EVIDENCE ONLY");
    expect(prompt).toContain("Slight tilt showing phone-case buttons");
    expect(prompt).toContain("Phone case held in hand");
  });

  it("uses default values when optional parameters are omitted", () => {
    const prompt = buildFrameInterpolationVideoPrompt();
    expect(prompt).toContain("single 4-second video clip");
    expect(prompt).toContain("aspect ratio 9:16");
    expect(prompt).toContain("Smooth, continuous natural transition");
  });
});
