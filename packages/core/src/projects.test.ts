import "fake-indexeddb/auto";
import { afterEach, describe, expect, it } from "vitest";
import { db, defaultSpark, defaultBanner, importProject, listLocalProjects, stageProject } from "./projects";
import { emptyWorkspace } from "./workspaces";
import { formaDataFromWorkspace } from "./adapters/forma";
import {
  planFromSources,
  createPlannedPages,
} from "@evetry/forma/document-plan";

afterEach(async () => {
  await db.projects.clear();
  await db.assets.clear();
  await db.workspaces.clear();
});
describe("project backups", () => {
  it("restores Forma composition drafts and local source photos under the new project", async () => {
    const project = {
      id: crypto.randomUUID(),
      app: "forma" as const,
      name: "Katalog",
      updatedAt: 1,
      data: defaultBanner,
    };
    const workspace = emptyWorkspace(project.id);
    workspace.products = [
      {
        id: "evetry:p1",
        name: "Tas",
        brandName: "Evetry",
        image: "data:image/png;base64,AA==",
        minPrice: 100,
        maxPrice: 100,
        slug: "tas",
        rating: null,
        reviewsCount: 0,
        brandVerified: false,
        tags: [],
        marketplaces: [],
        status: "PUBLISHED",
        createdAt: "2026-10-25",
      },
    ];
    const data = formaDataFromWorkspace(workspace);
    const composition = planFromSources(data, [
      { type: "product", id: "evetry:p1" },
    ]);
    const pages = createPlannedPages(data, composition);
    workspace.studio = {
      version: 1,
      composition,
      sources: composition.sources,
      selection: null,
      templateId: pages[0].templateId,
      activePageId: pages[0].id,
      pages,
    };
    const imported = await importProject(
      new File(
        [JSON.stringify({ version: 1, project, image: null, workspace })],
        "forma.json",
      ),
    );
    const saved = await db.workspaces.get(imported.id);
    expect(saved?.projectId).toBe(imported.id);
    expect(saved?.studio?.composition).toEqual(composition);
    expect(saved?.products[0].image).toBe(workspace.products[0].image);
    expect(
      createPlannedPages(
        formaDataFromWorkspace(saved!),
        saved!.studio!.composition!,
      )[0].title,
    ).toBe("Tas");
  });
  it("imports a backup as a new project without overwriting the original", async () => {
    const project = {
      id: crypto.randomUUID(),
      app: "spark" as const,
      name: "Ide saya",
      updatedAt: 1,
      data: { ...defaultSpark, subject: "Kemeja linen" },
    };
    await db.projects.put(project);
    const file = new File(
      [JSON.stringify({ version: 1, project, image: null })],
      "backup.json",
    );
    const imported = await importProject(file);
    expect(imported.id).not.toBe(project.id);
    expect(await db.projects.count()).toBe(2);
    expect(imported.data).toEqual(project.data);
  });
  it("rejects malformed backups without leaving partial projects", async () => {
    const file = new File(
      [JSON.stringify({ version: 99, project: {} })],
      "invalid.json",
    );
    await expect(importProject(file)).rejects.toThrow();
    expect(await db.projects.count()).toBe(0);
  });
});


describe("workspace project browser", () => {
  it("lists only saved projects for the requested app, newest first", async () => {
    const one = { id: crypto.randomUUID(), name: "Satu", app: "spark" as const, data: defaultSpark, updatedAt: 1 };
    const two = { ...one, id: crypto.randomUUID(), name: "Dua", updatedAt: 20 };
    const forma = { ...one, id: crypto.randomUUID(), app: "forma" as const, data: defaultBanner, updatedAt: 50 };
    stageProject({ ...one, id: crypto.randomUUID(), name: "Belum disimpan", updatedAt: 100 });
    await db.projects.bulkPut([one, two, forma]);
    expect((await listLocalProjects("spark")).map(item => item.id)).toEqual([two.id, one.id]);
    expect((await listLocalProjects("forma")).map(item => item.id)).toEqual([forma.id]);
  });
});
