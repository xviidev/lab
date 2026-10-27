import type { PresentationSettings } from "./presentation";

export type VideoTool = "workflow" | "concept" | "production" | "editing";
export type AssetRole =
  "reference" | "model" | "frame" | "clip" | "final" | "audio";
export interface VideoAsset {
  id: string;
  name: string;
  mime: string;
  size: number;
  role: AssetRole;
  sceneId: string | null;
  selected: boolean;
}
export interface VideoScene {
  id: string;
  title: string;
  seconds: number;
  purpose: string;
  visual: string;
  camera: string;
  motion: string;
  narration: string;
  screenText: string;
  transition: string;
}
export interface SavedVideoPrompt {
  text: string;
  source: string;
}
export interface VideoProject {
  modelSource?: "reference" | "external";
  excludedProductPhotoIds?: string[];
  presentation?: PresentationSettings;
  version: 1;
  id: string;
  title: string;
  tool: VideoTool;
  step: number;
  updatedAt: string;
  archived: boolean;
  productId: string | null;
  productName: string;
  description: string;
  attributeJson: string;
  catalogueReferences: { id: string; src: string; label: string }[];
  audience: string;
  objective: string;
  style: string;
  duration: number;
  aspectRatio: "9:16" | "1:1" | "16:9" | "4:5";
  concept: string;
  hook: string;
  cta: string;
  continuity: string;
  scenes: VideoScene[];
  assets: VideoAsset[];
  prompts: Partial<Record<string, SavedVideoPrompt>>;
  editingNotes: string;
  caption: string;
  completed: boolean;
}
export const VIDEO_STEPS = [
  "Produk",
  "Presentasi",
  "Presentasi",
  "Adegan",
  "Adegan",
  "Hasil",
];
export const VIDEO_TOOL_LABELS: Record<VideoTool, string> = {
  workflow: "Video Afiliasi",
  concept: "Konsep & Storyboard Video",
  production: "Produksi Adegan",
  editing: "Editing & Publikasi",
};
export function createVideoProject(tool: VideoTool = "workflow"): VideoProject {
  return {
    version: 1,
    id: crypto.randomUUID(),
    title: "Proyek Video Baru",
    tool,
    step:
      tool === "concept"
        ? 1
        : tool === "production"
          ? 3
          : tool === "editing"
            ? 5
            : 0,
    updatedAt: new Date().toISOString(),
    archived: false,
    productId: null,
    productName: "",
    description: "",
    attributeJson: "",
    catalogueReferences: [],
    audience: "",
    objective: "Mengenalkan produk dan mengajak melihat tautan afiliasi",
    style: "Natural, detail produk jelas",
    duration: 10,
    aspectRatio: "9:16",
    concept: "",
    hook: "",
    cta: "Lihat detail produk melalui tautan yang tersedia.",
    continuity: "",
    scenes: [],
    assets: [],
    prompts: {},
    editingNotes: "",
    caption: "",
    completed: false,
  };
}
export function createVideoScene(index: number): VideoScene {
  return {
    id: crypto.randomUUID(),
    title: `Adegan ${index + 1}`,
    seconds: 5,
    purpose: "",
    visual: "",
    camera: "",
    motion: "",
    narration: "",
    screenText: "",
    transition: "Cut",
  };
}
export function sceneAsset(
  project: VideoProject,
  sceneId: string,
  role: AssetRole,
): VideoAsset | undefined {
  return project.assets.find(
    (asset) =>
      asset.sceneId === sceneId && asset.role === role && asset.selected,
  );
}
export function sceneStatus(project: VideoProject, sceneId: string): string {
  return sceneAsset(project, sceneId, "clip")
    ? "Video Siap"
    : sceneAsset(project, sceneId, "frame")
      ? "Gambar Siap"
      : "Draft";
}
export function totalDuration(project: VideoProject): number {
  return project.scenes.reduce((sum, scene) => sum + scene.seconds, 0);
}
function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
const SCENE_FIELDS = [
  "title",
  "purpose",
  "visual",
  "camera",
  "motion",
  "narration",
  "screenText",
  "transition",
] as const;
export function parseStoryboard(text: string): {
  concept: string;
  hook: string;
  scenes: VideoScene[];
} {
  const value: unknown = JSON.parse(text);
  if (
    !record(value) ||
    !Array.isArray(value.scenes) ||
    !value.scenes.length ||
    value.scenes.length > 30
  )
    throw new Error(
      "Gunakan objek JSON dengan 1–30 adegan dalam scenes, tanpa blok Markdown.",
    );
  const scenes = value.scenes.map((scene, index) => {
    if (
      !record(scene) ||
      typeof scene.seconds !== "number" ||
      !Number.isFinite(scene.seconds) ||
      scene.seconds < 1 ||
      scene.seconds > 60
    )
      throw new Error(`Durasi adegan ${index + 1} harus 1–60 detik.`);
    const next = createVideoScene(index);
    next.seconds = scene.seconds;
    for (const key of SCENE_FIELDS) {
      if (
        scene[key] !== undefined &&
        (typeof scene[key] !== "string" || scene[key].length > 5000)
      )
        throw new Error(`Kolom ${key} pada adegan ${index + 1} tidak valid.`);
      if (typeof scene[key] === "string") next[key] = scene[key];
    }
    if (!next.visual.trim()) throw new Error(`Isi visual adegan ${index + 1}.`);
    return next;
  });
  return {
    concept:
      typeof value.concept === "string" ? value.concept.slice(0, 20000) : "",
    hook: typeof value.hook === "string" ? value.hook.slice(0, 5000) : "",
    scenes,
  };
}
export function validateVideoProject(value: unknown): VideoProject {
  if (
    !record(value) ||
    value.version !== 1 ||
    typeof value.id !== "string" ||
    !value.id ||
    !["workflow", "concept", "production", "editing"].includes(
      String(value.tool),
    )
  )
    throw new Error("Format proyek tidak valid.");
  const textFields = [
    "title",
    "updatedAt",
    "productName",
    "description",
    "attributeJson",
    "audience",
    "objective",
    "style",
    "concept",
    "hook",
    "cta",
    "continuity",
    "editingNotes",
    "caption",
  ];
  if (
    textFields.some(
      (key) => typeof value[key] !== "string" || value[key].length > 50000,
    ) ||
    typeof value.archived !== "boolean" ||
    typeof value.completed !== "boolean" ||
    !Number.isInteger(value.step) ||
    Number(value.step) < 0 ||
    Number(value.step) > 5 ||
    !Number.isFinite(value.duration) ||
    Number(value.duration) < 1 ||
    Number(value.duration) > 1800 ||
    !["9:16", "1:1", "16:9", "4:5"].includes(String(value.aspectRatio))
  )
    throw new Error("Pengaturan proyek tidak valid.");
  if (value.productId !== null && typeof value.productId !== "string")
    throw new Error("Produk tidak valid.");
  if (
    value.modelSource !== undefined &&
    !["reference", "external"].includes(String(value.modelSource))
  )
    throw new Error("Sumber model tidak valid.");
  if (
    value.excludedProductPhotoIds !== undefined &&
    (!Array.isArray(value.excludedProductPhotoIds) ||
      value.excludedProductPhotoIds.length > 12 ||
      value.excludedProductPhotoIds.some((id) => typeof id !== "string"))
  )
    throw new Error("Pilihan foto produk tidak valid.");
  if (value.presentation !== undefined) {
    const settings = value.presentation;
    if (
      !record(settings) ||
      ["framing", "background", "direction"].some(
        (key) =>
          typeof settings[key] !== "string" || settings[key].length > 5000,
      ) ||
      !Array.isArray(settings.actions) ||
      settings.actions.length > 4 ||
      new Set(settings.actions).size !== settings.actions.length ||
      settings.actions.some(
        (action) =>
          !["walk", "adjust", "detail", "turn"].includes(String(action)),
      ) ||
      typeof settings.secondsPerScene !== "number" ||
      !Number.isFinite(settings.secondsPerScene) ||
      settings.secondsPerScene < 1 ||
      settings.secondsPerScene > 60
    )
      throw new Error("Pengaturan presentasi tidak valid.");
  }
  if (
    !Array.isArray(value.scenes) ||
    value.scenes.length > 30 ||
    !Array.isArray(value.assets) ||
    value.assets.length > 200 ||
    !Array.isArray(value.catalogueReferences) ||
    value.catalogueReferences.length > 12 ||
    !record(value.prompts)
  )
    throw new Error("Isi proyek tidak valid.");
  const ids = new Set<string>();
  for (const scene of value.scenes) {
    if (
      !record(scene) ||
      typeof scene.id !== "string" ||
      ids.has(scene.id) ||
      SCENE_FIELDS.some(
        (key) => typeof scene[key] !== "string" || scene[key].length > 5000,
      ) ||
      typeof scene.seconds !== "number" ||
      !Number.isFinite(scene.seconds) ||
      scene.seconds < 1 ||
      scene.seconds > 60
    )
      throw new Error("Adegan tidak valid.");
    ids.add(scene.id);
  }
  const assetIds = new Set<string>();
  for (const asset of value.assets) {
    if (
      !record(asset) ||
      typeof asset.id !== "string" ||
      assetIds.has(asset.id) ||
      typeof asset.name !== "string" ||
      typeof asset.mime !== "string" ||
      typeof asset.selected !== "boolean" ||
      !["reference", "model", "frame", "clip", "final", "audio"].includes(
        String(asset.role),
      ) ||
      (asset.sceneId !== null && typeof asset.sceneId !== "string") ||
      typeof asset.size !== "number" ||
      !Number.isFinite(asset.size) ||
      asset.size < 0 ||
      asset.size > 50 * 1024 * 1024
    )
      throw new Error("Aset tidak valid.");
    validateAssetFile(
      { type: asset.mime, size: asset.size },
      asset.role as AssetRole,
    );
    assetIds.add(asset.id);
  }
  for (const image of value.catalogueReferences)
    if (
      !record(image) ||
      typeof image.id !== "string" ||
      typeof image.label !== "string" ||
      typeof image.src !== "string" ||
      !/^(https?:\/\/|data:image\/(png|jpeg|webp);base64,|\/(?!\/))/.test(
        image.src,
      )
    )
      throw new Error("Referensi katalog tidak valid.");
  for (const prompt of Object.values(value.prompts))
    if (
      !record(prompt) ||
      typeof prompt.text !== "string" ||
      prompt.text.length > 2000000 ||
      typeof prompt.source !== "string" ||
      prompt.source.length > 2000000
    )
      throw new Error("Prompt tersimpan tidak valid.");
  return value as unknown as VideoProject;
}
export function validateAssetFile(
  file: { type: string; size: number },
  role: AssetRole,
): void {
  const video = role === "clip" || role === "final";
  const audio = role === "audio";
  const types = video
    ? ["video/mp4", "video/webm"]
    : audio
      ? ["audio/mpeg", "audio/wav", "audio/x-wav", "audio/mp4", "audio/ogg"]
      : ["image/jpeg", "image/png", "image/webp"];
  if (!types.includes(file.type))
    throw new Error(
      video
        ? "Gunakan video MP4 atau WEBM."
        : audio
          ? "Gunakan audio MP3, WAV, M4A, atau OGG."
          : "Gunakan gambar JPG, PNG, atau WEBP.",
    );
  const limit = video ? 50 : audio ? 20 : 10;
  if (!file.size || file.size > limit * 1024 * 1024)
    throw new Error(
      `Ukuran ${video ? "video" : audio ? "audio" : "gambar"} maksimal ${limit} MB dan file tidak boleh kosong.`,
    );
}
