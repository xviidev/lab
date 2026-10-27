/** Browser-only project storage. Images are blobs; portable backups include them. */
import Dexie, { type EntityTable } from "dexie";
import { z } from "zod";
import type { Workspace } from "./workspaces";
import type { VideoProject } from "./video/video-project";
export type StoredVideo = VideoProject & { ownerId: string };
export type StoredVideoAsset = { id: string; projectId: string; blob: Blob };

export const bannerSchema = z.object({
  title: z.string().max(200),
  subtitle: z.string().max(500),
  eyebrow: z.string().max(100),
  background: z.string().regex(/^#[\da-f]{6}$/i),
  foreground: z.string().regex(/^#[\da-f]{6}$/i),
  layout: z.enum(["portrait", "square", "story"]),
});
export const sparkSchema = z.object({
  subject: z.string().max(3000),
  style: z.enum(["editorial", "product", "lifestyle"]),
  setting: z.string().max(1000),
  lighting: z.string().max(1000),
  ratio: z.enum(["4:5", "1:1", "9:16", "16:9"]),
  notes: z.string().max(3000),
});
export type BannerDraft = z.infer<typeof bannerSchema>;
export type SparkDraft = z.infer<typeof sparkSchema>;
const base = {
  id: z.string().uuid(),
  name: z.string().min(1).max(200),
  updatedAt: z.number().finite().nonnegative(),
};
export const projectSchema = z.discriminatedUnion("app", [
  z.object({ ...base, app: z.literal("forma"), data: bannerSchema }),
  z.object({ ...base, app: z.literal("spark"), data: sparkSchema }),
]);
export type Project = z.infer<typeof projectSchema>;
export type Asset = { projectId: string; blob: Blob };
// New editors live in memory until the first content/library mutation.
const pendingProjects = new Map<string, Project>();
export function stageProject(project: Project) {
  pendingProjects.set(project.id, project);
  return project;
}
export function pendingProject(id: string) {
  return pendingProjects.get(id);
}
export async function touchProject(id: string) {
  const updatedAt = Date.now();
  if (await db.projects.update(id, { updatedAt })) return;
  const project = pendingProjects.get(id);
  if (project) await db.projects.put({ ...project, updatedAt });
}
export const db = new Dexie("evetry-lab") as Dexie & {
  projects: EntityTable<Project, "id">;
  assets: EntityTable<Asset, "projectId">;
  workspaces: EntityTable<Workspace, "projectId">;
  videos: EntityTable<StoredVideo, "id">;
  videoAssets: EntityTable<StoredVideoAsset, "id">;
};
db.version(1).stores({ projects: "id, app, updatedAt", assets: "projectId" });
db.version(2).stores({
  projects: "id, app, updatedAt",
  assets: "projectId",
  workspaces: "projectId",
});
db.version(3).stores({
  projects: "id, app, updatedAt",
  assets: "projectId",
  workspaces: "projectId",
  videos: "id, ownerId",
  videoAssets: "id, projectId",
});

export const defaultBanner: BannerDraft = {
  title: "Bentuk baru.\nCerita baru.",
  subtitle: "Pilihan kecil untuk hari yang lebih berwarna.",
  eyebrow: "THE EVERYDAY EDIT",
  background: "#dce5d5",
  foreground: "#283d31",
  layout: "portrait",
};
export const defaultSpark: SparkDraft = {
  subject: "",
  style: "editorial",
  setting: "Studio dengan latar netral",
  lighting: "Cahaya alami yang lembut dari samping",
  ratio: "4:5",
  notes: "",
};

/** Only durable projects appear in workspace navigation, newest first and scoped to their app. */
export async function listLocalProjects(app: Project["app"]) {
  return (await db.projects.where("app").equals(app).sortBy("updatedAt")).reverse();
}

export function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportProject(project: Project) {
  const workspace = await db.workspaces.get(project.id);
  const { exportVideoBackup } =
    await import("./video/video-storage");
  const videos = await db.videos.where("ownerId").equals(project.id).toArray();
  const videoBackups = await Promise.all(
    videos.map(async (video) => (await exportVideoBackup(video)).text()),
  );
  const asset = await db.assets.get(project.id);
  let image: string | null = null;
  if (asset) {
    image = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("Gambar tidak dapat dibaca."));
      reader.readAsDataURL(asset.blob);
    });
  }
  const backupBlob = new Blob(
    [JSON.stringify({ version: 1, project, image, workspace, videoBackups })],
    {
      type: "application/json",
    },
  );
  if (backupBlob.size > 100 * 1024 * 1024)
    throw new Error(
      "Cadangan melebihi 100 MB. Kurangi ukuran aset sebelum mengekspor proyek.",
    );
  download(backupBlob, `${project.app}-${project.id.slice(0, 8)}.json`);
}

export async function importProject(file: File) {
  if (file.size > 100 * 1024 * 1024)
    throw new Error("Ukuran proyek maksimal 100 MB.");
  const backup = z
    .object({
      version: z.literal(1),
      project: projectSchema,
      image: z.string().nullable(),
      workspace: z.unknown().optional(),
      videoBackups: z.array(z.string()).max(100).optional(),
    })
    .parse(JSON.parse(await file.text()));
  const project = {
    ...backup.project,
    id: crypto.randomUUID(),
    updatedAt: Date.now(),
  };
  let blob: Blob | undefined;
  const { workspaceSchema } = await import("./workspaces");
  const workspace = backup.workspace
    ? (workspaceSchema.parse(backup.workspace) as Workspace)
    : undefined;
  const { decodeVideoBackup } =
    await import("./video/video-storage");
  const videos = await Promise.all(
    (backup.videoBackups ?? []).map(decodeVideoBackup),
  );
  if (workspace) {
    // Tool navigation must point at the newly imported video project IDs.
    const ids = new Map(
      videos.map((video) => [video.originalId, video.project.id]),
    );
    for (const key of Object.keys(workspace.drafts)) {
      const value = workspace.drafts[key];
      if (typeof value === "string" && ids.has(value))
        workspace.drafts[key] = ids.get(value)!;
    }
  }
  if (backup.image) {
    if (!/^data:image\/(png|jpeg|webp);base64,/.test(backup.image))
      throw new Error("Format gambar proyek tidak didukung.");
    blob = await (await fetch(backup.image)).blob();
    if (blob.size > 10 * 1024 * 1024)
      throw new Error("Gambar proyek maksimal 10 MB.");
    const bitmap = await createImageBitmap(blob);
    bitmap.close();
  }
  await db.transaction(
    "rw",
    [db.projects, db.assets, db.workspaces, db.videos, db.videoAssets],
    async () => {
      await db.projects.put(project);
      if (blob) await db.assets.put({ projectId: project.id, blob });
      if (workspace)
        await db.workspaces.put({ ...workspace, projectId: project.id });
      for (const video of videos) {
        await db.videos.put({ ...video.project, ownerId: project.id });
        await db.videoAssets.bulkPut(video.assets);
      }
    },
  );
  return project;
}
