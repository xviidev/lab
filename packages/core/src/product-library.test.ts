import "fake-indexeddb/auto";
import { afterEach, expect, test } from "vitest";
import { db, defaultSpark, importProject, stageProject } from "./projects";
import {
  emptyWorkspace,
  libraryProductPhotos,
  localProductSchema,
  readWorkspace,
  saveLibraryProduct,
  saveProductAttributeJson,
} from "./workspaces";
import type { CuratedProduct } from "./types";

const image = "data:image/png;base64,AA==";
const detailImage = "data:image/png;base64,AQ==";
function product(): CuratedProduct {
  return {
    id: "p",
    name: "Kemeja",
    image,
    brandName: "Lokal",
    minPrice: 100,
    maxPrice: 100,
    slug: "",
    rating: null,
    reviewsCount: 0,
    brandVerified: false,
    tags: ["cotton"],
    marketplaces: [],
    status: "PUBLISHED",
    createdAt: "2026-10-26",
  };
}
function project() {
  return stageProject({
    id: crypto.randomUUID(),
    name: "Pustaka Spark",
    app: "spark",
    data: defaultSpark,
    updatedAt: 1,
  });
}
afterEach(async () => {
  await Promise.all(db.tables.map((table) => table.clear()));
});

test("legacy products remain valid; enriched products reject invalid JSON and remote gallery photos", () => {
  expect(localProductSchema.parse(product()).description).toBeUndefined();
  for (const attributeJson of ["[]", "null", '"string"', "{broken"])
    expect(
      localProductSchema.safeParse({ ...product(), attributeJson }).success,
    ).toBe(false);
  expect(
    localProductSchema.safeParse({
      ...product(),
      photos: [
        {
          id: "remote",
          label: "Depan",
          image: "https://example.com/photo.jpg",
        },
      ],
    }).success,
  ).toBe(false);
  expect(libraryProductPhotos(product())).toEqual([
    { id: "primary", label: "Foto utama", image },
  ]);
});

test("editing products updates collection references and preserves independent workflow snapshots", async () => {
  const owner = project();
  const original = product();
  const workspace = {
    ...emptyWorkspace(owner.id),
    products: [original],
    collections: [{ id: "c", title: "Koleksi", products: [original] }],
    drafts: {
      "mix-match:outfit-draft": {
        product: original,
        visualDetails: "Edit khusus workflow",
      },
    },
  };
  await db.workspaces.put(workspace);
  const changed = {
    ...original,
    description: "Katun bertekstur, ukuran M",
    notes: "Detail jahitan",
    attributeJson: '{"material":"cotton"}',
    photos: [
      { id: "front", label: "Depan", image },
      { id: "detail", label: "Jahitan", image: detailImage },
    ],
  };
  const saved = await saveLibraryProduct(owner.id, changed);
  expect(saved.products[0]).toEqual(changed);
  expect(saved.collections[0].products[0]).toEqual(changed);
  expect(saved.drafts).toEqual(workspace.drafts);
  expect(await db.projects.get(owner.id)).toBeDefined();
  await expect(
    saveLibraryProduct(owner.id, { ...changed, attributeJson: "[]" }),
  ).rejects.toThrow();
  expect((await readWorkspace(owner.id)).products[0]).toEqual(changed);
});

test("attribute writeback preserves the latest product metadata and survives portable backup import", async () => {
  const owner = project();
  const original = {
    ...product(),
    description: "Deskripsi milik Lab",
    photos: [{ id: "detail", label: "Belakang", image: detailImage }],
  };
  await saveLibraryProduct(owner.id, original);
  const saved = await saveProductAttributeJson(
    owner.id,
    original.id,
    '{"color":"cream"}',
  );
  expect(saved.products[0].description).toBe(original.description);
  const imported = await importProject(
    new File(
      [
        JSON.stringify({
          version: 1,
          project: owner,
          image: null,
          workspace: saved,
        }),
      ],
      "backup.json",
      { type: "application/json" },
    ),
  );
  const restored = await readWorkspace(imported.id);
  expect(restored.products[0]).toEqual({
    ...original,
    attributeJson: '{"color":"cream"}',
  });
  expect(
    libraryProductPhotos(restored.products[0]).map((photo) => photo.image),
  ).toEqual([image, detailImage]);
});
