import { afterEach, expect, test, vi } from "vitest";
import { createReelProject } from "@evetry/core/reel-storage";
import { defaultReelTransform } from "@evetry/core/reel-document";
import { canvasFont, prepareReelFonts } from "./fonts";
import { elementTemplates } from "./element-templates";

afterEach(() => vi.unstubAllGlobals());
test("canvas text uses installed variable font names and awaits local faces before drawing", async () => {
  expect(canvasFont("Outfit", 700, 64)).toBe('700 64px "Outfit Variable", sans-serif');
  const load = vi.fn(() => Promise.resolve([]));
  vi.stubGlobal("document", { fonts: { load } });
  const project = createReelProject();
  project.tracks.find(track => track.kind === "element")!.clips.push({ id: "title", assetId: null, start: 0, duration: 3, in: 0, volume: 1,
    transform: { ...defaultReelTransform }, element: elementTemplates[2]!.create() });
  await prepareReelFonts(project);
  expect(load.mock.calls).toEqual([['700 16px "Outfit Variable", sans-serif'], ['400 16px "Outfit Variable", sans-serif']]);
  await prepareReelFonts(project);
  expect(load).toHaveBeenCalledTimes(2);
});
