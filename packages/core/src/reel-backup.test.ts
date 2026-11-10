import "fake-indexeddb/auto";
import Dexie from "dexie";
import { afterEach, expect, test } from "vitest";
import { db, importProject } from "./projects";
import { buildReelBackup, MAX_REEL_BACKUP_BYTES } from "./reel-backup";
import {
  createReelProject,
  deleteReelProject,
  saveReelAsset,
  saveReelProject,
} from "./reel-storage";
import { defaultReelTransform } from "./reel-document";

afterEach(async () => {
  await db.projects.clear();
  await db.reelProjects.clear();
  await db.reelAssets.clear();
});
async function fixture() {
  const project = createReelProject({ title: "Proyek lengkap" });
  project.assets = [
    { id: crypto.randomUUID(), name: "Klip", kind: "video", duration: 5 },
    {
      id: crypto.randomUUID(),
      name: "Audio pustaka",
      kind: "audio",
      duration: 8,
    },
  ];
  project.tracks[0].clips = [
    {
      id: crypto.randomUUID(),
      assetId: project.assets[0].id,
      start: 0.5,
      in: 1,
      duration: 3,
      volume: 0.4,
      transform: { ...defaultReelTransform, x: 50, rotation: 30 },
    },
  ];
  project.tracks[1].clips = [
    {
      id: crypto.randomUUID(),
      assetId: null,
      start: 1,
      in: 0,
      duration: 2,
      volume: 1,
      transform: defaultReelTransform,
      text: {
        value: "Teks\ndua baris",
        color: "#ff0000",
        fontSize: 48,
        align: "right",
      },
    },
  ];
  await saveReelProject(project);
  for (const asset of project.assets)
    await saveReelAsset(
      project.id,
      asset.id,
      new Blob([asset.name], { type: `${asset.kind}/mp4` }),
    );
  return project;
}
test("save registers launcher metadata, updates it, and delete removes the complete project", async () => {
  const p = await fixture();
  expect((await db.projects.get(p.id))?.app).toBe("reel");
  p.title = "Baru";
  p.width = 1080;
  p.height = 1080;
  await saveReelProject(p);
  expect(await db.projects.get(p.id)).toMatchObject({
    name: "Baru",
    data: { aspect: "square" },
  });
  await deleteReelProject(p.id);
  expect(await db.projects.count()).toBe(0);
  expect(await db.reelProjects.count()).toBe(0);
  expect(await db.reelAssets.count()).toBe(0);
});
test("Lab backup round-trip preserves edited content and all binary assets with fresh IDs", async () => {
  const p = await fixture();
  const backup = await buildReelBackup(p);
  const imported = await importProject(new File([backup], "reel.json"), "reel");
  const saved = (await db.reelProjects.get(imported.id))!;
  expect(imported.id).not.toBe(p.id);
  expect(saved.title).toBe(p.title);
  expect(saved.ownerId).toBe(imported.id);
  expect(saved.assets).toHaveLength(2);
  expect(saved.tracks[0].id).not.toBe(p.tracks[0].id);
  expect(saved.tracks[0].clips[0].id).not.toBe(p.tracks[0].clips[0].id);
  expect(saved.tracks[0].clips[0]).toMatchObject({
    assetId: saved.assets[0].id,
    start: 0.5,
    in: 1,
    duration: 3,
    volume: 0.4,
    transform: p.tracks[0].clips[0].transform,
  });
  expect(saved.tracks[1].clips[0].text).toEqual(p.tracks[1].clips[0].text);
  for (let i = 0; i < saved.assets.length; i++) {
    const asset = (await db.reelAssets.get(saved.assets[i].id))!;
    expect(asset.projectId).toBe(saved.id);
    expect(asset.id).not.toBe(p.assets[i].id);
    expect(await asset.blob.text()).toBe(p.assets[i].name);
  }
  expect(await db.projects.count()).toBe(2);
  expect((await db.reelProjects.get(p.id))?.tracks).toEqual(p.tracks);
});
test("invalid or incomplete backups leave no partial data", async () => {
  const p = await fixture();
  const payload = JSON.parse(await (await buildReelBackup(p)).text());
  await deleteReelProject(p.id);
  const cases = [
    (b: typeof payload) => b.reel.assets.pop(),
    (b: typeof payload) => b.reel.assets.push(b.reel.assets[0]),
    (b: typeof payload) => b.reel.assets[0].size++,
    (b: typeof payload) =>
      (b.reel.assets[0].data = "https://example.com/video.mp4"),
    (b: typeof payload) => (b.reel.document.tracks[0].clips[0].in = 100),
    (b: typeof payload) =>
      (b.reel.document.tracks[0].clips[0].assetId = "missing"),
    (b: typeof payload) =>
      (b.reel.document.tracks[1].id = b.reel.document.tracks[0].id),
    (b: typeof payload) => (b.reel.document.id = crypto.randomUUID()),
    (b: typeof payload) => delete b.reel,
  ];
  for (const corrupt of cases) {
    const bad = structuredClone(payload);
    corrupt(bad);
    await expect(
      importProject(new File([JSON.stringify(bad)], "bad.json")),
    ).rejects.toThrow();
    expect(await db.projects.count()).toBe(0);
    expect(await db.reelProjects.count()).toBe(0);
    expect(await db.reelAssets.count()).toBe(0);
  }
});
test("wrong app and oversized backups are rejected before saving", async () => {
  const p = await fixture();
  const payload = JSON.parse(await (await buildReelBackup(p)).text());
  payload.project.app = "spark";
  payload.project.data = {
    subject: "",
    style: "product",
    setting: "",
    lighting: "",
    ratio: "1:1",
    notes: "",
  };
  await expect(
    importProject(new File([JSON.stringify(payload)], "spark.json"), "reel"),
  ).rejects.toThrow("cadangan proyek Reel");
  const tooLarge = new File(["{}"], "large.json");
  Object.defineProperty(tooLarge, "size", { value: MAX_REEL_BACKUP_BYTES + 1 });
  await expect(importProject(tooLarge)).rejects.toThrow("100 MB");
  expect(await db.projects.count()).toBe(1);
});
test("missing local media blocks export instead of creating an incomplete snapshot", async () => {
  const p = await fixture();
  await db.reelAssets.delete(p.assets[1].id);
  await expect(buildReelBackup(p)).rejects.toThrow("tidak tersedia");
});
test("multi-megabyte library media survives portable encoding and decoding", async () => {
  const p = createReelProject();
  p.assets = [
    {
      id: crypto.randomUUID(),
      name: "Media besar",
      kind: "video",
      duration: 2,
    },
  ];
  const bytes = new Uint8Array(2 * 1024 * 1024).fill(255);
  await saveReelProject(p);
  await saveReelAsset(
    p.id,
    p.assets[0].id,
    new Blob([bytes], { type: "video/mp4" }),
  );
  const backup = await buildReelBackup(p);
  const imported = await importProject(new File([backup], "large.json"));
  const assets = await db.reelAssets
    .where("projectId")
    .equals(imported.id)
    .toArray();
  expect(assets[0].blob.size).toBe(bytes.length);
  expect(
    new Uint8Array(await assets[0].blob.arrayBuffer()).every(
      (value) => value === 255,
    ),
  ).toBe(true);
});
test("storage failure rolls back the imported media, document and launcher row together", async () => {
  const p = await fixture();
  const backup = await buildReelBackup(p);
  await deleteReelProject(p.id);
  let count = 0;
  const fail = () => {
    if (++count === 2) throw new Error("Kuota simulasi");
  };
  db.reelAssets.hook("creating", fail);
  try {
    await expect(
      importProject(new File([backup], "reel.json")),
    ).rejects.toThrow();
  } finally {
    db.reelAssets.hook("creating").unsubscribe(fail);
  }
  expect(await db.projects.count()).toBe(0);
  expect(await db.reelProjects.count()).toBe(0);
  expect(await db.reelAssets.count()).toBe(0);
});
test("version 5 registers legacy Reel documents without dropping unrelated stores", async () => {
  await db.delete();
  const old = new Dexie("evetry-lab");
  old.version(4).stores({
    projects: "id, app, updatedAt",
    assets: "projectId",
    workspaces: "projectId",
    videos: "id, ownerId",
    videoAssets: "id, projectId",
    reelProjects: "id, ownerId",
    reelAssets: "id, projectId",
  });
  const p = createReelProject();
  await old.table("reelProjects").put({ ...p, ownerId: "" });
  await old
    .table("videoAssets")
    .put({ id: "old-asset", projectId: "other", blob: new Blob(["legacy"]) });
  old.close();
  await db.open();
  expect((await db.projects.get(p.id))?.app).toBe("reel");
  expect((await db.reelProjects.get(p.id))?.ownerId).toBe(p.id);
  expect(await db.videoAssets.get("old-asset")).toBeTruthy();
  await db.videoAssets.clear();
});

test("backup round-trip preserves an extended image clip with a video transition", async () => {
  const project = await fixture();
  const assetId = crypto.randomUUID();
  project.assets.push({ id: assetId, name: "Foto.png", kind: "image", duration: 1 });
  project.tracks[0].clips.push({
    id: crypto.randomUUID(), assetId, start: 3.25, in: 0, duration: 2, volume: 0,
    transform: defaultReelTransform, transitionIn: { kind: "fade", duration: 0.25 },
  });
  await saveReelAsset(project.id, assetId, new Blob(["photo"], { type: "image/png" }));
  const backup = await buildReelBackup(project);
  const imported = await importProject(new File([backup], "reel.json"), "reel");
  const saved = (await db.reelProjects.get(imported.id))!;
  expect(saved.tracks[0].clips[1]).toMatchObject({
    assetId: saved.assets[2].id, duration: 2, transitionIn: { kind: "fade", duration: 0.25 },
  });
});
