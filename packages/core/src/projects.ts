/** Browser-only project storage. Images are blobs; portable backups include them. */
import Dexie, { type EntityTable } from "dexie";
import { z } from "zod";
import type { Workspace } from "./workspaces";
import type { VideoProject } from "./video/video-project";
import {
  reelProjectSchema,
  reelSummaryData,
  type ReelProject,
} from "./reel-document";
export type StoredVideo = VideoProject & { ownerId: string };
export type StoredVideoAsset = { id: string; projectId: string; blob: Blob };
export type StoredReel = ReelProject & { ownerId: string };
export type StoredReelPreview = { version: 1; blob: Blob; width: number; height: number };
export type StoredReelTimeline = {
  version: 1;
  duration: number;
  thumbnails: { time: number; blob: Blob }[];
  peaks: Float32Array;
};
export type StoredReelAsset = {
  id: string;
  projectId: string;
  blob: Blob;
  cover?: Blob;
  preview?: StoredReelPreview;
  timeline?: StoredReelTimeline;
};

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
/** Reel stores its timeline in the `reelProjects` table; the project row keeps a small pointer. */
export const reelSchema = z.object({
  aspect: z.enum(["portrait", "square", "landscape", "feed"]),
  fps: z.union([z.literal(24), z.literal(30), z.literal(60)]),
});
export type ReelDraft = z.infer<typeof reelSchema>;
const base = {
  id: z.string().uuid(),
  name: z.string().min(1).max(200),
  updatedAt: z.number().finite().nonnegative(),
};
export const projectSchema = z.discriminatedUnion("app", [
  z.object({ ...base, app: z.literal("forma"), data: bannerSchema }),
  z.object({ ...base, app: z.literal("spark"), data: sparkSchema }),
  z.object({ ...base, app: z.literal("reel"), data: reelSchema }),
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
  reelProjects: EntityTable<StoredReel, "id">;
  reelAssets: EntityTable<StoredReelAsset, "id">;
  aiAccess: EntityTable<{ id: "lab"; key: string }, "id">;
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
// Add Reel stores alongside existing Lab project data.
db.version(4).stores({
  projects: "id, app, updatedAt",
  assets: "projectId",
  workspaces: "projectId",
  videos: "id, ownerId",
  videoAssets: "id, projectId",
  reelProjects: "id, ownerId",
  reelAssets: "id, projectId",
});

// Register documents created before Reel participated in the Lab launcher.
db.version(5)
  .stores({
    projects: "id, app, updatedAt",
    assets: "projectId",
    workspaces: "projectId",
    videos: "id, ownerId",
    videoAssets: "id, projectId",
    reelProjects: "id, ownerId",
    reelAssets: "id, projectId",
  })
  .upgrade(async (tx) => {
    for (const row of await tx.table("reelProjects").toArray()) {
      const parsed = reelProjectSchema.safeParse(row);
      if (!parsed.success) continue;
      const p = parsed.data;
      const existing = await tx.table("projects").get(p.id);
      if (existing && existing.app !== "reel") continue;
      await tx
        .table("projects")
        .put({
          id: p.id,
          app: "reel",
          name: p.title,
          updatedAt: p.updatedAt,
          data: reelSummaryData(p),
        });
      await tx.table("reelProjects").update(p.id, { ownerId: p.id });
    }
  });
db.version(6).stores({ aiAccess: "id" });

export async function readLabAiKey() {
  return (await db.aiAccess.get("lab"))?.key;
}

export async function saveLabAiKey(key: string) {
  await db.aiAccess.put({ id: "lab", key });
}

export async function clearLabAiKey(expectedKey?: string) {
  if (expectedKey === undefined) {
    await db.aiAccess.delete("lab");
    return;
  }
  await db.aiAccess.where("id").equals("lab").and(({ key }) => key === expectedKey).delete();
}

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
export const defaultReel: ReelDraft = {
  aspect: "portrait",
  fps: 30,
};

const projectNameNouns = ["Awan", "Bintang", "Cahaya", "Embun", "Hujan", "Langit", "Ombak", "Purnama", "Rona", "Senja"];
const projectNameAdjectives = ["Biru", "Cerah", "Emas", "Hangat", "Jingga", "Jernih", "Lembut", "Perak", "Teduh", "Ungu"];

export function randomProjectName(): string {
  const [noun, adjective, number] = crypto.getRandomValues(new Uint16Array(3));
  return `${projectNameNouns[noun % projectNameNouns.length]} ${projectNameAdjectives[adjective % projectNameAdjectives.length]} ${100 + number % 900}`;
}

/** Only durable projects appear in workspace navigation, newest first and scoped to their app. */
export async function listLocalProjects(app: Project["app"]) {
  return (
    await db.projects.where("app").equals(app).sortBy("updatedAt")
  ).reverse();
}

export function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.hidden = true;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportProject(project: Project, studioSnapshot?: Pick<Workspace, "studio" | "assets">) {
  if (project.app === "reel") {
    const stored = await db.reelProjects.get(project.id);
    if (!stored) throw new Error("Dokumen Reel tidak tersedia.");
    const { downloadReelBackup } = await import("./reel-backup");
    await downloadReelBackup(stored);
    return;
  }
  const savedWorkspace = await db.workspaces.get(project.id);
  const workspace = studioSnapshot
    ? { ...savedWorkspace, ...studioSnapshot, projectId: project.id }
    : savedWorkspace;
  const { exportVideoBackup } = await import("./video/video-storage");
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

export async function importProject(file: File, expectedApp?: Project["app"]) {
  if (file.size > 100 * 1024 * 1024)
    throw new Error("Ukuran proyek maksimal 100 MB.");
  const backup = z
    .object({
      version: z.literal(1),
      project: projectSchema,
      image: z.string().nullable(),
      workspace: z.unknown().optional(),
      videoBackups: z.array(z.string()).max(100).optional(),
      reel: z.unknown().optional(),
    })
    .parse(JSON.parse(await file.text()));
  if (expectedApp && backup.project.app !== expectedApp)
    throw new Error("Gunakan cadangan proyek Reel.");
  if (backup.project.app === "reel") {
    if (!backup.reel)
      throw new Error("Cadangan Reel tidak memuat dokumen dan media.");
    const { decodeReelBackup } = await import("./reel-backup");
    const decoded = decodeReelBackup(backup.reel, backup.project.id);
    const p = decoded.project;
    const project: Project = {
      id: p.id,
      app: "reel",
      name: p.title,
      updatedAt: p.updatedAt,
      data: reelSummaryData(p),
    };
    await db.transaction(
      "rw",
      db.projects,
      db.reelProjects,
      db.reelAssets,
      async () => {
        await db.reelAssets.bulkPut(decoded.assets);
        await db.reelProjects.put({ ...p, ownerId: p.id });
        await db.projects.put(project);
      },
    );
    return project;
  }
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
  const { decodeVideoBackup } = await import("./video/video-storage");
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
