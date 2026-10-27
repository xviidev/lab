import assert from "node:assert/strict";
import { test } from "vitest";
import {
  defaultPresentation,
  presentationFor,
  presentationScenes,
  PRESENTATION_FRAMINGS,
} from "@evetry/core/video/presentation";
import {
  createVideoProject,
  validateVideoProject,
} from "@evetry/core/video/video-project";

test("simple presentation creates cropped walking and fabric adjustment shots without narration", () => {
  const project = createVideoProject();
  project.productName = "Celana biru";
  const scenes = presentationScenes(project);
  assert.equal(scenes.length, 2);
  assert.ok(scenes[0].visual.includes("waistband to the feet"));
  assert.ok(scenes[0].motion.includes("slow natural steps"));
  assert.ok(scenes[1].motion.includes("lightly pull the waistband"));
  assert.ok(scenes[1].motion.includes("without exaggerating stretch"));
  assert.ok(
    scenes.every((scene) => scene.narration === "" && scene.screenText === ""),
  );
  assert.deepEqual(presentationFor(project), defaultPresentation());
});
test("product-only framing replaces model movements and old drafts remain importable", () => {
  const project = createVideoProject();
  project.presentation = {
    ...defaultPresentation(),
    framing: PRESENTATION_FRAMINGS[5].value,
    actions: ["walk", "adjust", "turn"],
  };
  const scenes = presentationScenes(project);
  assert.ok(
    scenes.every((scene) => scene.motion.includes("No person or hands")),
  );
  assert.deepEqual(
    validateVideoProject(JSON.parse(JSON.stringify(project))).presentation,
    project.presentation,
  );
  const legacy = createVideoProject("production");
  delete legacy.presentation;
  assert.doesNotThrow(() => validateVideoProject(legacy));
  assert.deepEqual(presentationFor(legacy), defaultPresentation());
  assert.throws(
    () =>
      validateVideoProject({
        ...project,
        presentation: { ...project.presentation, actions: ["unknown"] },
      }),
    /presentasi/,
  );
  assert.throws(
    () =>
      validateVideoProject({
        ...project,
        presentation: { ...project.presentation, secondsPerScene: NaN },
      }),
    /presentasi/,
  );
  project.presentation.actions = [];
  assert.throws(() => presentationScenes(project), /gerakan/);
});
