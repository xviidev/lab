import { SETTINGS_OPTIONS } from "../video-settings";
import { createVideoScene } from "./video-project";
import type { VideoProject, VideoScene } from "./video-project";

export const PRESENTATION_FRAMINGS = [
  {
    label: "Celana · Pinggang sampai Kaki",
    value:
      "Frame only from the waistband to the feet. Keep the complete trousers and hems visible. Exclude the torso, face, and head; hands may enter only to demonstrate the waistband or pockets.",
  },
  {
    label: "Baju · Leher sampai Pinggul",
    value:
      "Frame from below the chin to the hips, showing the complete top and sleeves. Keep the face and mouth outside the frame.",
  },
  {
    label: "Sepatu · Lutut sampai Kaki",
    value:
      "Frame from the knees to the feet, focusing on the original footwear. Keep the upper body, head, and face outside the frame.",
  },
  {
    label: "Tas · Produk & Tangan",
    value:
      "Frame the bag, hands, and only the necessary torso area. Preserve the complete bag and visible straps. Keep the face and mouth outside the frame.",
  },
  {
    label: "Topi · Fokus Mahkota & Brim",
    value:
      "Frame the hat crown and brim on the model, with the mouth and lower face outside the frame. Keep the original hat shape and visible branding clear.",
  },
  {
    label: "Produk Saja · Tanpa Model",
    value:
      "Show only the complete product without a person, body, mannequin, or hands. Use a modest camera movement to present its supported visible details.",
  },
] as const;
export const PRESENTATION_ACTIONS = [
  {
    id: "walk",
    label: "Berjalan Santai",
    motion:
      "The model takes one or two slow natural steps, showing how the product moves. Keep the chosen crop fixed; do not tilt up to reveal the face.",
  },
  {
    id: "adjust",
    label: "Sentuh / Rapikan Produk",
    motion:
      "The model gently touches or adjusts one visible product detail. For trousers, lightly pull the waistband or nearby fabric outward once and release it, without exaggerating stretch, changing fit, or claiming elasticity. Keep hands natural and key seams visible.",
  },
  {
    id: "detail",
    label: "Close-up Detail",
    motion:
      "Make one slow, modest camera push-in toward a detail visible in the source, such as stitching, a pocket, fastening, or texture. Do not reveal an unsupported side or invent construction.",
  },
  {
    id: "turn",
    label: "Putar Badan Sedikit",
    motion:
      "The model makes a small controlled body turn to display a supported angle. Do not turn to a back or side that is not established by the supplied references. Keep the product crop fixed.",
  },
] as const;
export type PresentationAction = (typeof PRESENTATION_ACTIONS)[number]["id"];
export interface PresentationSettings {
  framing: string;
  background: string;
  actions: PresentationAction[];
  secondsPerScene: number;
  direction: string;
}
export function defaultPresentation(): PresentationSettings {
  return {
    framing: PRESENTATION_FRAMINGS[0].value,
    background: SETTINGS_OPTIONS[6].value,
    actions: ["walk", "adjust"],
    secondsPerScene: 5,
    direction: "",
  };
}
export function presentationFor(project: VideoProject): PresentationSettings {
  return project.presentation ?? defaultPresentation();
}
export function presentationScenes(project: VideoProject): VideoScene[] {
  const settings = presentationFor(project);
  if (!settings.actions.length)
    throw new Error("Pilih sedikitnya satu gerakan presentasi.");
  if (!settings.framing.trim() || !settings.background.trim())
    throw new Error("Isi framing dan background terlebih dahulu.");
  if (
    !Number.isFinite(settings.secondsPerScene) ||
    settings.secondsPerScene < 1 ||
    settings.secondsPerScene > 60
  )
    throw new Error("Durasi adegan harus 1–60 detik.");
  return settings.actions.map((action, index) => {
    const preset = PRESENTATION_ACTIONS.find((entry) => entry.id === action);
    if (!preset) throw new Error("Gerakan presentasi tidak valid.");
    const scene = createVideoScene(index);
    scene.title = preset.label;
    scene.seconds = settings.secondsPerScene;
    scene.visual = `${project.productName || "Produk referensi"} presented faithfully. ${settings.framing} Background: ${settings.background}. ${settings.direction}`;
    scene.camera =
      action === "detail"
        ? "Slow close-up push-in, keep the selected product crop."
        : "Steady camera, fixed product crop, no upward tilt or automatic full-body framing.";
    scene.motion =
      settings.framing === PRESENTATION_FRAMINGS[5].value
        ? "Product remains still and fully visible; one modest camera movement across supported visible details. No person or hands."
        : preset.motion;
    scene.purpose = "Menampilkan bentuk, gerakan, dan detail asli produk.";
    scene.narration = "";
    scene.screenText = "";
    return scene;
  });
}
