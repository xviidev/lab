import "fake-indexeddb/auto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { db, defaultSpark, importProject, stageProject } from "./projects";
import {
  emptyWorkspace,
  patchWorkspace,
  saveToolDraft,
  readWorkspace,
} from "./workspaces";
import { createVideoProject } from "./video/video-project";
import {
  saveVideoProject,
  listVideoProjects,
  saveVideoAsset,
  exportVideoBackup,
} from "./video/video-storage";

afterEach(async () => {
  vi.unstubAllGlobals();
  await Promise.all(db.tables.map((table) => table.clear()));
});
function project() {
  return {
    id: crypto.randomUUID(),
    app: "spark" as const,
    name: "Proyek Spark",
    updatedAt: 1,
    data: defaultSpark,
  };
}
describe("adapted Evetry workspaces", () => {
  it("does not change an existing project's timestamp when reading or applying an unchanged library", async () => {
    const p = project();
    await db.projects.put(p);
    await readWorkspace(p.id);
    await patchWorkspace(p.id, { products: [], collections: [] });
    expect(await db.projects.get(p.id)).toEqual(p);
    expect(await db.workspaces.get(p.id)).toBeUndefined();
  });
  it("keeps an opened editor and unchanged library in memory until the first edit", async () => {
    const p = stageProject(project());
    expect(await readWorkspace(p.id)).toEqual(emptyWorkspace(p.id));
    await patchWorkspace(p.id, { products: [], assets: [] });
    expect(await db.projects.get(p.id)).toBeUndefined();
    expect(await db.workspaces.get(p.id)).toBeUndefined();
    await saveToolDraft(p.id, "clean:input", "Tas baru");
    expect((await db.projects.get(p.id))?.name).toBe(p.name);
    expect((await readWorkspace(p.id)).drafts["clean:input"]).toBe("Tas baru");
    const saved = await db.projects.get(p.id);
    await saveToolDraft(p.id, "clean:input", "Tas baru");
    expect(await db.projects.get(p.id)).toEqual(saved);
  });
  it("commits a pending project and its first library edit atomically", async () => {
    const p = stageProject(project());
    await patchWorkspace(p.id, {
      assets: [
        { id: "asset", name: "Foto", image: "data:image/png;base64,AA==" },
      ],
    });
    expect(await db.projects.get(p.id)).toMatchObject({
      id: p.id,
      name: p.name,
    });
    expect((await readWorkspace(p.id)).assets).toHaveLength(1);
  });
  it("merges simultaneous tool and library saves without dropping either document", async () => {
    const p = project();
    await db.projects.put(p);
    await Promise.all([
      saveToolDraft(p.id, "clean:input", { target: "Tas olive" }),
      patchWorkspace(p.id, {
        assets: [
          { id: "asset", name: "Foto", image: "data:image/png;base64,AA==" },
        ],
      }),
    ]);
    const saved = await db.workspaces.get(p.id);
    expect(saved?.drafts["clean:input"]).toEqual({ target: "Tas olive" });
    expect(saved?.assets).toHaveLength(1);
  });
  it("keeps each Spark project’s video archive separate", async () => {
    const one = project(),
      two = project();
    const video = createVideoProject("workflow");
    await saveVideoProject(video, one.id);
    expect(await listVideoProjects(one.id)).toHaveLength(1);
    expect(await listVideoProjects(two.id)).toEqual([]);
  });
  it("imports the library, tool drafts, video project and binary assets together with new IDs", async () => {
    vi.stubGlobal(
      "FileReader",
      class {
        result = "";
        onload: (() => void) | null = null;
        readAsDataURL(blob: Blob) {
          void blob.arrayBuffer().then((bytes) => {
            this.result = `data:${blob.type};base64,${Buffer.from(bytes).toString("base64")}`;
            this.onload?.();
          });
        }
      },
    );
    const original = project();
    const video = createVideoProject("workflow");
    const assetId = crypto.randomUUID();
    video.assets = [
      {
        id: assetId,
        name: "Foto.png",
        mime: "image/png",
        size: 4,
        role: "reference",
        sceneId: null,
        selected: true,
      },
    ];
    await saveVideoProject(video, original.id);
    await saveVideoAsset(
      video.id,
      assetId,
      new Blob(["test"], { type: "image/png" }),
    );
    const videoBackup = await (await exportVideoBackup(video)).text();
    const workspace = {
      ...emptyWorkspace(original.id),
      drafts: {
        "video:VideoAffiliateView.projectId": video.id,
        "hub:active-tool": "video",
      },
    };
    const file = new File(
      [
        JSON.stringify({
          version: 1,
          project: original,
          image: null,
          workspace,
          videoBackups: [videoBackup],
        }),
      ],
      "lab.json",
    );
    const imported = await importProject(file);
    const videos = await listVideoProjects(imported.id);
    expect(videos).toHaveLength(1);
    expect(videos[0].id).not.toBe(video.id);
    expect(
      (await db.workspaces.get(imported.id))?.drafts[
        "video:VideoAffiliateView.projectId"
      ],
    ).toBe(videos[0].id);
    const restored = await db.videoAssets.get(videos[0].assets[0].id);
    expect(await restored?.blob.text()).toBe("test");
  });
  it("rejects a corrupt video backup before creating any partial Lab project", async () => {
    const p = project();
    const file = new File(
      [
        JSON.stringify({
          version: 1,
          project: p,
          image: null,
          workspace: emptyWorkspace(p.id),
          videoBackups: ['{"format":"broken"}'],
        }),
      ],
      "bad.json",
    );
    await expect(importProject(file)).rejects.toThrow();
    expect(await db.projects.count()).toBe(0);
    expect(await db.workspaces.count()).toBe(0);
  });
});
