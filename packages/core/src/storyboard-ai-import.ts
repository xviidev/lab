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
  frameModeEnabled = true,
}: {
  ratio?: string;
  productNames?: string[];
  templateLabel?: string;
  templateDescription?: string;
  templateGuidance?: string;
  frameModeEnabled?: boolean;
} = {}): string {
  const productLine = productNames.length
    ? `Produk: ${productNames.join(", ")}.`
    : "Produk: sesuai foto referensi terlampir.";
  const templateLine = templateLabel
    ? `Templat storyboard: ${templateLabel}${templateDescription ? ` (${templateDescription})` : ""}.`
    : "Susunan bebas: sesuaikan jumlah dan urutan frame dengan sisi serta fitur yang terlihat pada foto referensi.";

  if (!frameModeEnabled) {
    return [
      "Analisis SEMUA foto referensi produk yang saya lampirkan secara menyeluruh. Dilarang keras berhalusinasi atau mengarang fitur.",
      productLine,
      templateLine,
      `Rasio video: ${ratio}.`,
      "",
      "ATURAN UTAMA (MODE FRAME NONAKTIF - LIHAT SEMUA GAMBAR):",
      "1. Perhatikan dengan teliti SELURUH gambar referensi yang dilampirkan (detail sisi, tekstur, potongan, material, dan warna asli). Jangan mengarang komponen atau sisi yang tidak ada di referensi.",
      "2. Buat alur video yang natural dan berkesinambungan tanpa adegan terputus.",
      "3. Fisika Nyata: Dilarang keras menampilkan objek atau tangan melayang (no floating objects/hands). Pegangan tangan harus kuat pada tepi produk, dan produk yang diletakkan harus menempel mantap pada permukaan di bawah pengaruh gravitasi.",
      "4. Tulis isi visual, motion, primaryVisual, dan continuity dalam bahasa Inggris yang ringkas dan akurat. Judul frame (title) dalam bahasa Indonesia.",
      "5. Kembalikan HANYA JSON valid.",
      ...(templateGuidance ? ["", "ARAHAN TEMPLAT:", templateGuidance] : []),
      "",
      "FORMAT JSON:",
      JSON.stringify(
        {
          primaryVisual: "Clear establishing shot of the product matching all attached references.",
          continuity: "Consistent lighting, materials, and colors matching the provided reference photos.",
          frames: [
            {
              title: "Tampak Awal",
              startSource: "primary",
              keyframeMode: "start_only",
              seconds: 4,
              visual: "Establishing view directly supported by the attached reference photos.",
              motion: "Smooth natural motion transitioning through the visible details.",
            },
          ],
        },
        null,
        2,
      ),
    ].join("\n");
  }

  return [
    "Analisis foto referensi produk yang saya lampirkan, lalu susun storyboard video produk berantai dalam format JSON.",
    productLine,
    templateLine,
    `Rasio video: ${ratio}.`,
    "",
    "ATURAN PENTING & SKEMA FRAME TUNGGAL (MODE FRAME AKTIF):",
    "1. Amati sisi, warna, bahan, tekstur, potongan, dan fitur yang BENAR-BENAR TERLIHAT pada foto referensi. Jangan mengarang fitur atau sisi yang tidak terlihat di foto.",
    "2. Perhatikan gambar bahan interpolasi frame (START FRAME vs END FRAME) sebagai referensi acuan transisi agar gerakan antar-frame menyambung secara presisi tanpa lompatan.",
    "3. Aturan Mode Frame (keyframeMode):",
    '   - "start_only": Video di-generate dari SATU gambar awal (visual). AI video mengalirkan gerakan secara natural tanpa dipaksa mencocokkan gambar akhir.',
    '   - "start_end": Video diinterpolasikan dari gambar awal (visual) ke gambar akhir (endVisual). Gunakan mode ini HANYA untuk frame terakhir (penutup video) agar menghasilkan pose penutup yang stabil dan terencana.',
    '   - "image_only": Gambar diam pembuka tanpa gerakan (hanya visual).',
    "4. Aturan Sumber Gambar Awal (startSource):",
    '   - Frame 1: Gunakan "startSource": "primary" (menggunakan foto referensi utama produk).',
    '   - Frame berikutnya: Gunakan "startSource": "previous_end" agar pose akhir frame sebelumnya otomatis menjadi pose awal frame ini.',
    "5. Fisika Realistis & Dilarang Halusinasi:",
    "   - TIDAK BOLEH ADA OBJEK/TANGAN MELAYANG (no floating components, no detached hands).",
    "   - Pegangan tangan harus solid pada tepi produk, dan produk yang diletakkan harus menempel mantap pada permukaan meja di bawah pengaruh gravitasi.",
    "   - Jangan mengarang tombol, motif, atau bagian belakang yang tidak tampak pada referensi.",
    "6. Tulis isi field visual, endVisual, motion, primaryVisual, dan continuity dalam bahasa Inggris yang ringkas, presisi, dan teknis. Judul frame (title) gunakan bahasa Indonesia singkat.",
    "7. Kembalikan HANYA JSON valid tanpa penjelasan atau markdown tambahan di luar JSON.",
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
            keyframeMode: "start_only",
            seconds: 4,
            visual: "Initial view of the product established from the main reference photo.",
            motion: "Smooth slow camera or product movement from the initial angle.",
          },
          {
            title: "Detail Fitur",
            startSource: "previous_end",
            keyframeMode: "start_end",
            seconds: 4,
            visual: "Continuing view from the previous end keyframe.",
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
