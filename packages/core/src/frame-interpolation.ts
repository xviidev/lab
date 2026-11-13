export type FrameInterpolationRatio = "9:16" | "16:9" | "1:1";

export interface FrameInterpolationPromptInput {
  startImageLabel?: string;
  endImageLabel?: string;
  seconds?: number;
  ratio?: FrameInterpolationRatio;
  motionDescription?: string;
  subjectContext?: string;
}

export function buildFrameInterpolationVideoPrompt({
  seconds = 4,
  ratio = "9:16",
  motionDescription = "",
  subjectContext = "",
}: FrameInterpolationPromptInput = {}): string {
  const motionLine = motionDescription.trim()
    ? `Motion direction: ${motionDescription.trim()}`
    : "Motion direction: Smooth, continuous natural transition from the exact pose and framing of the START FRAME directly into the exact pose and framing of the END FRAME.";

  const subjectLine = subjectContext.trim()
    ? `Subject context: ${subjectContext.trim()}.`
    : "";

  return [
    `Animate between the designated START FRAME and END FRAME as a single ${seconds}-second video clip, aspect ratio ${ratio}. Interpolate smoothly between both keyframe images.`,
    "KEYFRAME ASSIGNMENT: At time 0, start exactly with the START FRAME image (matching perspective, subject pose, lighting, and background). At the final second, conclude precisely at the END FRAME image.",
    ...(subjectLine ? [subjectLine] : []),
    motionLine,
    "STRICT PHYSICAL REALISM & NO FLOATING OBJECTS: Every object must obey real-world gravity and physics. No floating phones, no detached hands, no floating cases, and no drifting accessories. Any held item must remain firmly and naturally gripped by realistic fingers; any resting item must sit solidly on its table/surface without sliding or levitating.",
    "NO PHANTOM ELEMENTS & VISUAL EVIDENCE ONLY: Show only the surfaces, edges, textures, and details clearly visible in the supplied START and END frames. Do not invent unseen reverse sides, fake buttons, phantom decorations, extra fingers, or morphing geometry to bridge the transition.",
    "CAMERA & LIGHTING CONTINUITY: Keep the lighting temperature, shadows, and environment stable throughout the clip. One continuous camera movement without jump cuts, glitches, or visual morphing artifacts.",
  ]
    .filter(Boolean)
    .join("\n\n");
}
