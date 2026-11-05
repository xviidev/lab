import "fake-indexeddb/auto";
import { afterEach, expect, test } from "vitest";
import { db, type StoredReelTimeline } from "./projects";
import { createReelProject, saveReelProject, saveReelAsset, saveReelTimeline, loadReelTimeline,
  deleteReelProject, clearReelPreview, saveReelPreview, loadReelPreview, loadReelAsset } from "./reel-storage";
import { buildReelBackup } from "./reel-backup";

afterEach(async () => { await db.projects.clear(); await db.reelProjects.clear(); await db.reelAssets.clear(); });
const cache = (): StoredReelTimeline => ({ version: 1, duration: 3,
  thumbnails: [{ time: 0, blob: new Blob(["thumbnail"], { type: "image/webp" }) }],
  peaks: new Float32Array([0, 0.5, 1]),
});

test("timeline cache survives reload separately from source, preview and portable backups", async () => {
  const project = createReelProject(), id = crypto.randomUUID();
  project.assets.push({ id, name: "Media", kind: "video", duration: 3 });
  await saveReelProject(project);
  await saveReelAsset(project.id, id, new Blob(["original"], { type: "video/mp4" }));
  await saveReelPreview(project.id, id, { version: 1, width: 960, height: 540, blob: new Blob(["proxy"]) });
  expect(await saveReelTimeline(project.id, id, cache())).toBe(true);
  expect([...(await loadReelTimeline(id))!.peaks]).toEqual([0, 0.5, 1]);
  expect(await clearReelPreview("other", id)).toBe(false);
  expect(await clearReelPreview(project.id, id)).toBe(true);
  expect(await loadReelPreview(id)).toBeNull();
  expect(await loadReelTimeline(id)).not.toBeNull();
  expect(await (await loadReelAsset(id))?.text()).toBe("original");
  const backup = JSON.parse(await (await buildReelBackup(project)).text());
  expect(atob(backup.reel.assets[0].data)).toBe("original");
  expect(JSON.stringify(backup)).not.toContain('"peaks"');
  await saveReelAsset(project.id, id, new Blob(["replacement"]));
  expect(await loadReelTimeline(id)).toBeNull();
});

test("invalid caches and late results cannot overwrite another owner or recreate a deleted project", async () => {
  const project = createReelProject(), id = crypto.randomUUID();
  await saveReelProject(project); await saveReelAsset(project.id, id, new Blob(["source"]));
  expect(await saveReelTimeline("other", id, cache())).toBe(false);
  await expect(saveReelTimeline(project.id, id, { ...cache(), peaks: new Float32Array([NaN]) })).rejects.toThrow("tidak valid");
  await saveReelTimeline(project.id, id, cache());
  await deleteReelProject(project.id);
  expect(await saveReelTimeline(project.id, id, cache())).toBe(false);
  expect(await loadReelTimeline(id)).toBeNull();
});
