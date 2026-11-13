import { z } from "zod";
import type { StoryboardFrame } from "./storyboard";

const aiFrameSchema = z.object({
  title: z.string().trim().min(1).max(120),
  seconds: z.number().int().min(1).max(20).optional(),
  startSource: z.enum(["primary", "derived", "previous_end"]).optional(),
  keyframeMode: z.enum(["start_only", "start_end", "image_only"]).optional(),
  visual: z.string().max(2000).optional(),
  endVisual: z.string().max(2000).optional(),
  motion: z.string().max(2000).optional(),
});

const aiStoryboardObjectSchema = z.object({
  primaryVisual: z.string().trim().max(2000).optional(),
  continuity: z.string().trim().max(2000).optional(),
  frames: z.array(aiFrameSchema).min(1).max(12),
});

const aiStoryboardPayloadSchema = z.union([
  aiStoryboardObjectSchema,
  z.array(aiFrameSchema).min(1).max(12),
]);

export type AiStoryboardImportResult = {
  primaryVisual?: string;
  continuity?: string;
  frames: StoryboardFrame[];
};

export function buildAiStoryboardPrompt({
  ratio = "9:16",
  productNames = [],
  templateLabel,
  templateDescription,
  templateGuidance,
}: {
  ratio?: string;
  productNames?: string[];
  templateLabel?: string;
  templateDescription?: string;
  templateGuidance?: string;
} = {}): string {
  const productLine = productNames.length
    ? `Produk: ${productNames.join(", ")}.`
    : "Produk: sesuai foto referensi terlampir.";
  const templateLine = templateLabel
    ? `Templat storyboard: ${templateLabel}${templateDescription ? ` (${templateDescription})` : ""}.`
    : "Susunan bebas: sesuaikan jumlah dan urutan frame dengan sisi serta fitur yang terlihat pada foto referensi.";
  return [
    "Analisis foto referensi produk yang saya lampirkan, lalu susun storyboard video produk berantai dalam format JSON.",
    productLine,
    templateLine,
    `Rasio video: ${ratio}.`,
    "",
    "ATURAN PENTING:",
    "1. Amati sisi, warna, bahan, tekstur, potongan, dan fitur yang BENAR-BENAR TERLIHAT pada foto referensi. Jangan mengarang fitur atau sisi yang tidak terlihat di foto.",
    "2. Buat alur berantai agar semua klip menyambung tanpa lompatan:",
    '   - Frame 1: gunakan "startSource": "primary" (memakai foto utama). Jika Frame 1 hanya foto diam pembuka, pakai "keyframeMode": "image_only" dengan "visual". Jika Frame 1 langsung bergerak ke pose berikutnya, pakai "keyframeMode": "start_end" dengan "visual", "endVisual", dan "motion".',
    '   - Frame 2 dan seterusnya: gunakan "startSource": "previous_end" dan "keyframeMode": "start_end" sehingga gambar akhir frame sebelumnya otomatis menjadi gambar awal frame ini. Untuk frame berantai, cukup isi "endVisual" (pose/sisi akhir berikutnya) dan "motion" (gerakan transisi dari frame sebelumnya). Jika ada adegan terpisah yang butuh gambar awal baru, pakai "startSource": "derived" dengan "visual".',
    '   - Frame terakhir (penutup): wajib memiliki "endVisual" yang berfungsi sebagai pose penutup (closing hero shot) yang tenang dan stabil (steady final hold/view) menghadap kamera, menuntaskan transisi tanpa terpotong mendadak.',
    "3. Fisika realistis & dilarang mengarang: Jangan ada objek melayang (floating objects/hands), tangan terdistorsi, atau bagian yang tidak terlihat pada foto referensi.",
    "4. Tulis isi field visual, endVisual, motion, primaryVisual, dan continuity dalam bahasa Inggris yang ringkas, jelas, dan spesifik. Judul frame (title) boleh bahasa Indonesia singkat.",
    "5. Kembalikan HANYA JSON valid tanpa penjelasan tambahan.",
    ...(templateGuidance ? ["", "ARAHAN TEMPLAT:", templateGuidance] : []),
    "",
    "FORMAT JSON:",
    JSON.stringify(
      {
        primaryVisual: "Clear opening shot of the product matching the main reference angle and surface.",
        continuity: "Consistent lighting, product color, material texture, and clean setting across all clips.",
        frames: [
          {
            title: "Tampak Awal",
            startSource: "primary",
            keyframeMode: "start_end",
            seconds: 4,
            visual: "Initial view of the product established from the main reference photo.",
            endVisual: "The product slightly angled to highlight its silhouette, edges, or secondary visible details.",
            motion: "Smooth slow camera or product movement from the initial angle.",
          },
          {
            title: "Detail Fitur",
            startSource: "previous_end",
            keyframeMode: "start_end",
            seconds: 4,
            endVisual: "Closer view of a key feature or side clearly visible in the reference photo.",
            motion: "Continue smoothly from the previous end pose into the highlighted detail.",
          },
        ],
      },
      null,
      2,
    ),
  ].join("\n");
}

function stripJsonFence(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*\r?\n([\s\S]*?)\r?\n```$/i);
  return fenced ? fenced[1]!.trim() : trimmed;
}

export function parseAiStoryboardJson(raw: string): AiStoryboardImportResult {
  const text = stripJsonFence(raw);
  if (!text) throw new Error("Tempel JSON hasil dari AI terlebih dahulu.");
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(text);
  } catch {
    throw new Error("Format JSON tidak valid. Pastikan hanya menempel JSON yang lengkap.");
  }
  const validated = aiStoryboardPayloadSchema.safeParse(parsedJson);
  if (!validated.success) {
    throw new Error("Struktur JSON tidak sesuai format frame Storyboard.");
  }
  const payload = Array.isArray(validated.data)
    ? { frames: validated.data }
    : validated.data;

  const frames: StoryboardFrame[] = payload.frames.map((item, index) => {
    const startSource =
      index === 0 && item.startSource === "previous_end"
        ? "primary"
        : (item.startSource ?? (index > 0 ? "previous_end" : "primary"));
    const endVisual = item.endVisual?.trim() ?? "";
    const keyframeMode =
      item.keyframeMode ?? (endVisual ? "start_end" : "start_only");
    const visual = item.visual?.trim() ?? "";
    const motion = item.motion?.trim() ?? "";

    if (startSource !== "previous_end" && !visual) {
      throw new Error(`Frame ${index + 1} (${item.title}): "visual" wajib diisi jika tidak memakai akhir klip sebelumnya.`);
    }
    if (keyframeMode === "start_end" && !endVisual) {
      throw new Error(`Frame ${index + 1} (${item.title}): "endVisual" wajib diisi untuk mode start_end.`);
    }
    if (keyframeMode !== "image_only" && !motion) {
      throw new Error(`Frame ${index + 1} (${item.title}): "motion" wajib diisi untuk klip video.`);
    }

    return {
      id: crypto.randomUUID(),
      title: item.title,
      seconds: item.seconds ?? 4,
      motionPreset: "",
      focusProductId: null,
      startSource,
      keyframeMode,
      visual,
      endVisual,
      motion,
    };
  });

  return {
    ...(payload.primaryVisual ? { primaryVisual: payload.primaryVisual } : {}),
    ...(payload.continuity ? { continuity: payload.continuity } : {}),
    frames,
  };
}
