import { validateVideoProject } from "./video-project";
import type { VideoProject } from "./video-project";

import { db, touchProject } from "../projects";
import {
  localProductSchema,
  readWorkspace,
  saveLibraryProduct,
} from "../workspaces";
export async function listVideoProjects(ownerId = ""): Promise<VideoProject[]> {
  const rows = await db.videos.where("ownerId").equals(ownerId).toArray();
  return rows
    .map(validateVideoProject)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
export async function saveVideoProject(
  project: VideoProject,
  ownerId = "",
): Promise<void> {
  await db.transaction("rw", db.videos, db.projects, async () => {
    await db.videos.put({ ...project, ownerId });
    if (ownerId) await touchProject(ownerId);
  });
}
export async function saveVideoAsset(
  projectId: string,
  id: string,
  blob: Blob,
): Promise<void> {
  await db.videoAssets.put({ id, projectId, blob });
}
export async function loadVideoAsset(id: string): Promise<Blob | null> {
  return (await db.videoAssets.get(id))?.blob ?? null;
}

/** Explicitly move a legacy video's embedded product snapshot into its owning product list. */
export async function promoteVideoProduct(
  project: VideoProject,
  ownerId: string,
): Promise<VideoProject> {
  const workspace = await readWorkspace(ownerId);
  if (workspace.products.some((product) => product.id === project.productId))
    return project;
  const photos = [...project.catalogueReferences];
  for (const asset of project.assets.filter(
    (item) => item.role === "reference" && item.selected,
  )) {
    const blob = await loadVideoAsset(asset.id);
    if (!blob)
      throw new Error(
        "Foto produk lama tidak ditemukan. Pilih produk dari panel Produk.",
      );
    photos.push({ id: asset.id, src: await blobData(blob), label: asset.name });
  }
  const unique = [
    ...new Map(photos.map((photo) => [photo.src, photo])).values(),
  ];
  if (!unique.length)
    throw new Error(
      "Data lama belum memiliki foto. Tambahkan produk di panel Produk, lalu pilih untuk video ini.",
    );
  const product = localProductSchema.parse({
    id: crypto.randomUUID(),
    name: project.productName || project.title,
    brandName: "",
    slug: "",
    image: unique[0].src,
    description: project.description,
    attributeJson: project.attributeJson,
    photos: unique.map((photo) => ({
      id: photo.id,
      label: photo.label,
      image: photo.src,
    })),
    minPrice: 0,
    maxPrice: 0,
    rating: null,
    reviewsCount: 0,
    brandVerified: false,
    tags: [],
    marketplaces: [],
    status: "PUBLISHED",
    createdAt: new Date().toISOString(),
  });
  const next = {
    ...project,
    productId: product.id,
    excludedProductPhotoIds: [],
  };
  await db.transaction(
    "rw",
    db.workspaces,
    db.projects,
    db.videos,
    async () => {
      await saveLibraryProduct(ownerId, product);
      await saveVideoProject(next, ownerId);
    },
  );
  return next;
}
function blobData(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      typeof reader.result === "string"
        ? resolve(reader.result)
        : reject(new Error("Aset tidak dapat diekspor."));
    reader.onerror = () => reject(new Error("Aset tidak dapat dibaca."));
    reader.readAsDataURL(blob);
  });
}
export async function exportVideoBackup(project: VideoProject): Promise<Blob> {
  const assets: { id: string; data: string }[] = [];
  for (const asset of project.assets) {
    const blob = await loadVideoAsset(asset.id);
    if (!blob)
      throw new Error(
        `Aset ${asset.name} hilang. Proyek tidak diekspor agar cadangan tidak berisi file yang hilang.`,
      );
    assets.push({ id: asset.id, data: await blobData(blob) });
  }
  return new Blob(
    [
      JSON.stringify({
        format: "evetry-video-backup",
        version: 1,
        project,
        assets,
      }),
    ],
    { type: "application/json" },
  );
}
export async function decodeVideoBackup(text: string) {
  const value: unknown = JSON.parse(text);
  if (
    !value ||
    typeof value !== "object" ||
    !("format" in value) ||
    value.format !== "evetry-video-backup" ||
    !("version" in value) ||
    value.version !== 1 ||
    !("project" in value) ||
    !("assets" in value) ||
    !Array.isArray(value.assets)
  )
    throw new Error(
      "Gunakan cadangan proyek Video Afiliasi dari Magic Prompt.",
    );
  const project = validateVideoProject(value.project);
  if (value.assets.length !== project.assets.length)
    throw new Error("Cadangan aset tidak lengkap.");
  const records = new Map<string, string>();
  for (const item of value.assets) {
    if (
      !item ||
      typeof item !== "object" ||
      !("id" in item) ||
      typeof item.id !== "string" ||
      !("data" in item) ||
      typeof item.data !== "string" ||
      records.has(item.id)
    )
      throw new Error("Data cadangan aset tidak valid.");
    records.set(item.id, item.data);
  }
  const newProject: VideoProject = {
    ...project,
    id: crypto.randomUUID(),
    title: `${project.title} (Impor)`,
    archived: false,
    updatedAt: new Date().toISOString(),
    assets: project.assets.map((asset) => ({
      ...asset,
      id: crypto.randomUUID(),
    })),
  };
  const decoded = project.assets.map((asset, index) => {
    const data = records.get(asset.id);
    const prefix = `data:${asset.mime};base64,`;
    if (!data?.startsWith(prefix))
      throw new Error(`Format aset ${asset.name} tidak valid.`);
    const binary = atob(data.slice(prefix.length));
    if (binary.length !== asset.size)
      throw new Error(`Ukuran aset ${asset.name} tidak sesuai cadangan.`);
    return {
      id: newProject.assets[index].id,
      projectId: newProject.id,
      blob: new Blob([Uint8Array.from(binary, (char) => char.charCodeAt(0))], {
        type: asset.mime,
      }),
    };
  });
  return { project: newProject, assets: decoded, originalId: project.id };
}
export async function importVideoBackup(
  text: string,
  ownerId = "",
): Promise<VideoProject> {
  const decoded = await decodeVideoBackup(text);
  await db.transaction("rw", db.videos, db.videoAssets, async () => {
    await db.videoAssets.bulkPut(decoded.assets);
    await db.videos.put({ ...decoded.project, ownerId });
  });
  return decoded.project;
}
export function downloadVideoBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name.replace(/[<>:"/\\|?*]/g, "-");
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
