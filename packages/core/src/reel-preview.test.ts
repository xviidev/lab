import "fake-indexeddb/auto";
import { afterEach, expect, test } from "vitest";
import { db } from "./projects";
import {
  createReelProject, saveReelProject, saveReelAsset, saveReelPreview,
  loadReelAsset, loadReelPreview, loadReelPreviewAsset, deleteReelProject,
} from "./reel-storage";
import { buildReelBackup } from "./reel-backup";

afterEach(async () => {
  await db.projects.clear(); await db.reelProjects.clear(); await db.reelAssets.clear();
});

test("preview cache persists separately while original loading and portable backups keep the source", async () => {
  const project = createReelProject(), id = crypto.randomUUID();
  project.assets.push({ id, name: "4K", kind: "video", duration: 3, width: 3840, height: 2160 });
  await saveReelProject(project);
  await saveReelAsset(project.id, id, new Blob(["original"], { type: "video/mp4" }));
  expect(await loadReelPreview(id)).toBeNull();
  expect(await (await loadReelPreviewAsset(id))?.text()).toBe("original");
  expect(await saveReelPreview(project.id, id, {
    version: 1, width: 960, height: 540, blob: new Blob(["proxy"], { type: "video/mp4" }),
  })).toBe(true);
  expect(await (await loadReelAsset(id))?.text()).toBe("original");
  expect(await (await loadReelPreviewAsset(id))?.text()).toBe("proxy");
  const backup = JSON.parse(await (await buildReelBackup(project)).text());
  expect(atob(backup.reel.assets[0].data)).toBe("original");
  expect(JSON.stringify(backup)).not.toContain('"preview"');
  // Replacing an immutable-ID asset explicitly also invalidates its derived cache.
  await saveReelAsset(project.id, id, new Blob(["replacement"]));
  expect(await loadReelPreview(id)).toBeNull();
});

test("late preview results cannot recreate deleted assets or write another project's cache", async () => {
  const project = createReelProject(), id = crypto.randomUUID();
  const preview = { version: 1 as const, width: 960, height: 540, blob: new Blob(["proxy"]) };
  await saveReelProject(project);
  await saveReelAsset(project.id, id, new Blob(["source"]));
  expect(await saveReelPreview("other", id, preview)).toBe(false);
  expect(await saveReelPreview(project.id, id, preview)).toBe(true);
  await deleteReelProject(project.id);
  expect(await saveReelPreview(project.id, id, preview)).toBe(false);
  expect(await db.reelAssets.count()).toBe(0);
  await expect(saveReelPreview(project.id, id, { ...preview, width: 3840 })).rejects.toThrow("tidak valid");
});

test("unknown or invalid cache versions fall back to the original", async () => {
  const id = crypto.randomUUID();
  await db.reelAssets.put({ id, projectId: "p", blob: new Blob(["source"]),
    preview: { version: 2, width: 960, height: 540, blob: new Blob(["old cache"]) } as never });
  expect(await loadReelPreview(id)).toBeNull();
  expect(await (await loadReelPreviewAsset(id))?.text()).toBe("source");
});
