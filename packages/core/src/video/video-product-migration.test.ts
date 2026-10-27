import "fake-indexeddb/auto";
import { expect, test, vi } from "vitest";
import { db, defaultSpark } from "../projects";
import { readWorkspace } from "../workspaces";
import { createVideoProject } from "./video-project";
import { promoteVideoProduct, saveVideoProject } from "./video-storage";

async function fixture() {
  const ownerId = crypto.randomUUID();
  await db.projects.put({
    id: ownerId,
    app: "spark",
    name: "QA",
    updatedAt: 1,
    data: defaultSpark,
  });
  const video = {
    ...createVideoProject(),
    productName: "Produk lama",
    description: "Detail lama",
    attributeJson: '{"color":"blue"}',
    catalogueReferences: [
      { id: "main", label: "Depan", src: "data:image/png;base64,AA==" },
    ],
  };
  await saveVideoProject(video, ownerId);
  return { ownerId, video };
}

test("legacy video data can move into Products without replacing an existing product", async () => {
  const { ownerId, video } = await fixture();
  const migrated = await promoteVideoProduct(video, ownerId);
  const workspace = await readWorkspace(ownerId);
  expect(workspace.products).toHaveLength(1);
  expect(workspace.products[0].id).toBe(migrated.productId);
  expect(workspace.products[0].description).toBe(video.description);
  expect(workspace.products[0].attributeJson).toBe(video.attributeJson);
  expect((await db.videos.get(video.id))?.productId).toBe(migrated.productId);
  await promoteVideoProduct(migrated, ownerId);
  expect((await readWorkspace(ownerId)).products).toHaveLength(1);
});

test("legacy product migration rolls back if the video cannot be linked", async () => {
  const { ownerId, video } = await fixture();
  const put = vi
    .spyOn(db.videos, "put")
    .mockRejectedValueOnce(new Error("Storage failure"));
  try {
    await expect(promoteVideoProduct(video, ownerId)).rejects.toThrow(
      "Storage failure",
    );
    expect((await readWorkspace(ownerId)).products).toHaveLength(0);
    expect((await db.videos.get(video.id))?.productId).toBeNull();
  } finally {
    put.mockRestore();
  }
});
