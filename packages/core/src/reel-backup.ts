/** Portable Lab JSON. Every library asset is embedded; imports always create new IDs. */
import { z } from "zod";
import { db, download } from "./projects";
import {
  reelProjectSchema,
  reelSummaryData,
  type ReelProject,
  isEmbeddedReelSvg,
} from "./reel-document";

export const MAX_REEL_BACKUP_BYTES = 100 * 1024 * 1024;
const assetSchema = z.object({
  id: z.string().min(1),
  mime: z.string().regex(/^(?:video|audio|image|application)\/[\w.+-]+$/),
  size: z.number().int().positive().max(MAX_REEL_BACKUP_BYTES),
  data: z
    .string()
    .min(4)
    .refine(
      (data) => data.length % 4 === 0 && /^[A-Za-z0-9+/]*={0,2}$/.test(data),
      "Data media harus berupa base64.",
    ),
});
const payloadSchema = z.object({
  version: z.literal(1),
  document: reelProjectSchema,
  assets: z.array(assetSchema).max(10000),
});

function validateReferences(project: ReelProject) {
  const assets = new Map(project.assets.map((a) => [a.id, a]));
  const tracks = new Set<string>(),
    clips = new Set<string>();
  if (assets.size !== project.assets.length)
    throw new Error("ID aset cadangan berulang.");
  for (const track of project.tracks) {
    if (tracks.has(track.id)) throw new Error("ID track cadangan berulang.");
    tracks.add(track.id);
    for (const clip of track.clips) {
      if (clips.has(clip.id)) throw new Error("ID klip cadangan berulang.");
      clips.add(clip.id);
      if (track.kind === "text") {
        if (!clip.text || clip.element || clip.assetId !== null)
          throw new Error("Klip teks cadangan tidak valid.");
      } else if (track.kind === "element") {
        if (!clip.element || clip.text || (clip.element.kind !== "image" && clip.assetId !== null) ||
            (clip.element.kind === "image" && (!clip.assetId || assets.get(clip.assetId)?.kind !== "image")))
          throw new Error("Elemen cadangan tidak valid.");
      } else {
        const asset = clip.assetId ? assets.get(clip.assetId) : undefined;
        if (
          !asset ||
          (asset.kind !== track.kind && !(track.kind === "video" && asset.kind === "image")) ||
          clip.text ||
          clip.element ||
          (asset.kind !== "image" && clip.in + clip.duration > asset.duration + 1e-6)
        )
          throw new Error("Referensi atau durasi media cadangan tidak valid.");
      }
    }
  }
}

export async function buildReelBackup(document: ReelProject): Promise<Blob> {
  const project = reelProjectSchema.parse(document);
  validateReferences(project);
  const rows = await db.transaction("r", db.reelAssets, async () => {
    const result = [];
    for (const asset of project.assets) {
      const row = await db.reelAssets.get(asset.id);
      if (!row || row.projectId !== project.id || !row.blob.size)
        throw new Error(`Media ${asset.name} tidak tersedia di perangkat.`);
      result.push(row);
    }
    return result;
  });
  if (
    rows.reduce((size, row) => size + 4 * Math.ceil(row.blob.size / 3), 0) >
    MAX_REEL_BACKUP_BYTES
  )
    throw new Error("Cadangan maksimal 100 MB termasuk media tersemat.");
  const assets = [];
  for (const row of rows) {
    if (row.blob.type === "image/svg+xml" && !isEmbeddedReelSvg(await row.blob.text()))
      throw new Error("SVG cadangan harus mandiri tanpa referensi luar.");
    const bytes = new Uint8Array(await row.blob.arrayBuffer());
    const parts = [];
    for (let i = 0; i < bytes.length; i += 32768)
      parts.push(String.fromCharCode(...bytes.subarray(i, i + 32768)));
    assets.push(
      assetSchema.parse({
        id: row.id,
        mime: /^(?:video|audio|image|application)\/[\w.+-]+$/.test(row.blob.type)
          ? row.blob.type
          : "application/octet-stream",
        size: bytes.length,
        data: btoa(parts.join("")),
      }),
    );
  }
  const blob = new Blob(
    [
      JSON.stringify({
        version: 1,
        project: {
          id: project.id,
          app: "reel",
          name: project.title,
          updatedAt: project.updatedAt,
          data: reelSummaryData(project),
        },
        image: null,
        reel: { version: 1, document: project, assets },
      }),
    ],
    { type: "application/json" },
  );
  if (blob.size > MAX_REEL_BACKUP_BYTES)
    throw new Error("Cadangan maksimal 100 MB termasuk media tersemat.");
  return blob;
}

export async function downloadReelBackup(document: ReelProject): Promise<void> {
  download(await buildReelBackup(document), `reel-${document.id.slice(0, 8)}.json`);
}

export function decodeReelBackup(value: unknown, originalId: string) {
  const payload = payloadSchema.parse(value);
  const original = payload.document;
  validateReferences(original);
  if (original.id !== originalId)
    throw new Error("ID dokumen cadangan tidak sesuai proyek.");
  const records = new Map(payload.assets.map((a) => [a.id, a]));
  if (
    records.size !== payload.assets.length ||
    records.size !== original.assets.length ||
    original.assets.some((a) => !records.has(a.id))
  )
    throw new Error("Media cadangan tidak lengkap atau berulang.");
  const id = crypto.randomUUID();
  const ids = new Map(original.assets.map((a) => [a.id, crypto.randomUUID()]));
  const assets = original.assets.map((asset) => {
    const record = records.get(asset.id)!;
    const bytes = Uint8Array.from(atob(record.data), (char) =>
      char.charCodeAt(0),
    );
    if (bytes.length !== record.size)
      throw new Error("Ukuran media cadangan tidak sesuai.");
    if (record.mime === "image/svg+xml" && !isEmbeddedReelSvg(new TextDecoder().decode(bytes)))
      throw new Error("SVG cadangan harus mandiri tanpa referensi luar.");
    return {
      id: ids.get(asset.id)!,
      projectId: id,
      blob: new Blob([bytes], { type: record.mime }),
    };
  });
  const project: ReelProject = {
    ...original,
    id,
    updatedAt: Date.now(),
    assets: original.assets.map((a) => ({ ...a, id: ids.get(a.id)! })),
    tracks: original.tracks.map((t) => ({
      ...t,
      id: crypto.randomUUID(),
      clips: t.clips.map((c) => ({
        ...c,
        id: crypto.randomUUID(),
        assetId: c.assetId ? ids.get(c.assetId)! : null,
      })),
    })),
  };
  return { project, assets };
}
