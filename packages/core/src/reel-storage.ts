/** Reel persistence. The timeline lives in `reelProjects`; binary media in `reelAssets`. */
import { liveQuery } from "dexie";
import { db, randomProjectName, touchProject, type StoredReelPreview, type StoredReelTimeline } from "./projects";
import {
  reelProjectSchema,
  reelSummaryData,
  type ReelProject,
} from "./reel-document";

export async function loadReelProject(id: string): Promise<ReelProject | null> {
  const row = await db.reelProjects.get(id);
  if (!row) return null;
  // Stored rows carry an extra ownerId; the document schema strips it.
  return reelProjectSchema.parse(row);
}

export async function saveReelProject(
  project: ReelProject,
  ownerId = project.id,
): Promise<void> {
  const valid = reelProjectSchema.parse(project);
  await db.transaction("rw", db.reelProjects, db.projects, async () => {
    await db.reelProjects.put({ ...valid, ownerId });
    const existing = await db.projects.get(valid.id);
    if (existing && existing.app !== "reel")
      throw new Error("ID proyek sudah digunakan aplikasi lain.");
    await db.projects.put({
      id: valid.id,
      app: "reel",
      name: valid.title,
      updatedAt: valid.updatedAt,
      data: reelSummaryData(valid),
    });
    if (ownerId !== valid.id) await touchProject(ownerId);
  });
}

export function createReelProject(
  options: {
    title?: string;
    width?: number;
    height?: number;
    fps?: 24 | 30 | 60;
  } = {},
): ReelProject {
  const now = Date.now();
  return reelProjectSchema.parse({
    version: 2,
    id: crypto.randomUUID(),
    title: options.title ?? randomProjectName(),
    width: options.width ?? 1080,
    height: options.height ?? 1920,
    fps: options.fps ?? 30,
    updatedAt: now,
    tracks: [
      {
        id: crypto.randomUUID(),
        kind: "video",
        name: "Video",
        muted: false,
        hidden: false,
        clips: [],
      },
      {
        id: crypto.randomUUID(),
        kind: "text",
        name: "Teks",
        muted: false,
        hidden: false,
        clips: [],
      },
      {
        id: crypto.randomUUID(),
        kind: "audio",
        name: "Audio",
        muted: false,
        hidden: false,
        clips: [],
      },
      { id: crypto.randomUUID(), kind: "element", name: "Elemen", muted: false, hidden: false, clips: [] },
    ],
  });
}

export async function saveReelAsset(
  projectId: string,
  id: string,
  blob: Blob,
  cover?: Blob,
): Promise<void> {
  await db.reelAssets.put({ id, projectId, blob, cover });
}

export async function loadReelAsset(id: string): Promise<Blob | null> {
  return (await db.reelAssets.get(id))?.blob ?? null;
}

export async function loadReelCover(id: string): Promise<Blob | undefined> {
  return (await db.reelAssets.get(id))?.cover;
}

/** Derived cache only: never replaces the original blob or enters portable documents. */
export async function loadReelPreview(id: string): Promise<StoredReelPreview | null> {
  const preview = (await db.reelAssets.get(id))?.preview;
  return preview?.version === 1 && preview.blob instanceof Blob && preview.blob.size > 0 &&
    preview.width > 0 && preview.height > 0 && Math.max(preview.width, preview.height) <= 960
    ? preview : null;
}

export async function loadReelPreviewAsset(id: string): Promise<Blob | null> {
  return (await loadReelPreview(id))?.blob ?? loadReelAsset(id);
}

export async function saveReelPreview(projectId: string, id: string, preview: StoredReelPreview) {
  if (preview.version !== 1 || !preview.blob.size || !Number.isInteger(preview.width) ||
      !Number.isInteger(preview.height) || Math.min(preview.width, preview.height) < 1 ||
      Math.max(preview.width, preview.height) > 960)
    throw new Error("Preview ringan tidak valid.");
  return db.transaction("rw", db.reelAssets, async () => {
    const asset = await db.reelAssets.get(id);
    // A cancelled job cannot recreate an asset after project deletion or overwrite another owner.
    if (!asset || asset.projectId !== projectId) return false;
    await db.reelAssets.update(id, { preview });
    return true;
  });
}

export async function clearReelPreview(projectId: string, id: string) {
  return db.transaction("rw", db.reelAssets, async () => {
    if ((await db.reelAssets.get(id))?.projectId !== projectId) return false;
    await db.reelAssets.update(id, { preview: undefined });
    return true;
  });
}

function validTimeline(value?: StoredReelTimeline): value is StoredReelTimeline {
  return !!value && value.version === 1 && Number.isFinite(value.duration) && value.duration > 0 &&
    value.peaks instanceof Float32Array && value.peaks.length <= 20000 &&
    value.peaks.every(peak => Number.isFinite(peak) && peak >= 0 && peak <= 1) &&
    Array.isArray(value.thumbnails) && value.thumbnails.length <= 64 &&
    value.thumbnails.every((frame, i, frames) => Number.isFinite(frame.time) && frame.time >= 0 &&
      frame.time < value.duration && (i === 0 || frame.time > frames[i - 1]!.time) &&
      frame.blob instanceof Blob && frame.blob.size > 0 && frame.blob.type.startsWith("image/"));
}

export async function loadReelTimeline(id: string): Promise<StoredReelTimeline | null> {
  const value = (await db.reelAssets.get(id))?.timeline;
  return validTimeline(value) ? value : null;
}

export async function saveReelTimeline(projectId: string, id: string, timeline: StoredReelTimeline) {
  if (!validTimeline(timeline)) throw new Error("Cache timeline tidak valid.");
  return db.transaction("rw", db.reelAssets, async () => {
    if ((await db.reelAssets.get(id))?.projectId !== projectId) return false;
    await db.reelAssets.update(id, { timeline });
    return true;
  });
}

export function watchReelTimelines(
  projectId: string,
  ids: string[],
  changed: (values: Map<string, StoredReelTimeline>) => void,
  failed: () => void,
) {
  const subscription = liveQuery(async () => {
    const rows = await db.reelAssets.bulkGet(ids);
    return new Map(rows.filter(row => row?.projectId === projectId && validTimeline(row.timeline))
      .map(row => [row!.id, row!.timeline!]));
  }).subscribe({ next: changed, error: failed });
  return () => subscription.unsubscribe();
}

export async function deleteReelProject(id: string): Promise<void> {
  await db.transaction(
    "rw",
    db.projects,
    db.reelProjects,
    db.reelAssets,
    async () => {
      await db.reelAssets.where("projectId").equals(id).delete();
      await db.reelProjects.delete(id);
      if ((await db.projects.get(id))?.app === "reel")
        await db.projects.delete(id);
    },
  );
}
