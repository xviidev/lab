import "fake-indexeddb/auto";
import { afterEach, expect, test } from "vitest";
import { db, importProject } from "./projects";
import { createReelProject, saveReelProject, saveReelAsset } from "./reel-storage";
import { defaultReelTransform, isEmbeddedReelSvg, reelProjectSchema } from "./reel-document";
import { buildReelBackup } from "./reel-backup";

afterEach(async () => { await db.reelAssets.clear(); await db.reelProjects.clear(); await db.projects.clear(); });
test("version-one documents migrate without changing IDs, timing, text or artwork", () => {
  const project = createReelProject();
  project.tracks[1]!.clips.push({ id: "title", assetId: null, start: 1, duration: 2, in: 0, volume: 1,
    transform: { ...defaultReelTransform }, text: { value: "Legacy", color: "#123456", fontSize: 48, align: "center" } });
  const legacy = { ...project, version: 1, tracks: project.tracks.filter(track => track.kind !== "element") };
  const migrated = reelProjectSchema.parse(legacy);
  expect(migrated).toEqual({ ...legacy, version: 2 });
  expect(() => reelProjectSchema.parse({ ...legacy, version: 99 })).toThrow();
});
test("shape and embedded SVG image elements round-trip through portable backups with new asset IDs", async () => {
  const project = createReelProject(), assetId = crypto.randomUUID();
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M0 0H24V24H0Z" fill="#ff0000"/></svg>';
  project.assets.push({ id: assetId, name: "Embedded icon", kind: "image", duration: 0, width: 24, height: 24 });
  const track = project.tracks.find(item => item.kind === "element")!;
  track.clips.push({ id: "image", assetId, start: 0, duration: 5, in: 0, volume: 1, transform: { ...defaultReelTransform },
    element: { kind: "image", width: 300, height: 300 } });
  await saveReelProject(project); await saveReelAsset(project.id, assetId, new Blob([svg], { type: "image/svg+xml" }));
  const imported = await importProject(new File([await buildReelBackup(project)], "elements.json", { type: "application/json" }));
  const document = await db.reelProjects.get(imported.id);
  const image = document!.tracks.find(item => item.kind === "element")!.clips[0]!;
  expect(document!.version).toBe(2); expect(image.assetId).not.toBe(assetId);
  expect(image.element).toEqual(track.clips[0]!.element);
  expect(await (await db.reelAssets.get(image.assetId!))!.blob.text()).toBe(svg);
});
test("unsafe SVG references and invalid geometry cannot enter a durable backup", async () => {
  expect(isEmbeddedReelSvg('<svg><image href="https://example.com/image.png"/></svg>')).toBe(false);
  expect(isEmbeddedReelSvg('<svg onload="alert(1)"></svg>')).toBe(false);
  expect(isEmbeddedReelSvg('<svg><foreignObject/></svg>')).toBe(false);
  expect(isEmbeddedReelSvg('<svg><path fill="url(#local)"/></svg>')).toBe(true);
  expect(isEmbeddedReelSvg('<svg><path style="fill:url(\'#local\')"/></svg>')).toBe(true);
  expect(isEmbeddedReelSvg('<svg><path fill="url(https://example.com/fill)"/></svg>')).toBe(false);
  const project = createReelProject();
  project.tracks[0]!.clips.push({ id: "bad", assetId: null, start: 0, duration: 2, in: 0, volume: 1,
    transform: defaultReelTransform, element: { kind: "image", width: -1, height: 200 } });
  expect(() => reelProjectSchema.parse(project)).toThrow();
});
