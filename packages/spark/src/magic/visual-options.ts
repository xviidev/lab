import {
  SHOT_OPTIONS as FASHION_SHOT_OPTIONS,
  type ShotOption,
} from "./mix-match/shot-options";
export { SETTINGS_OPTIONS } from "@evetry/core/video-settings";
export const POSE_OPTIONS = [
  {
    label: "Ikuti komposisi produk",
    value:
      "follow the selected product composition; show no person unless a supplied person reference is relevant",
  },
  {
    label: "Tangan memegang produk",
    value:
      "natural source-supported hand grip holding the product at realistic scale without hiding its key details; keep the body outside any hands-only crop",
  },
  {
    label: "Menunjukkan detail produk",
    value:
      "one supplied hand gently indicates a visible product detail without obscuring ports, labels or the product silhouette",
  },
  {
    label: "Penggunaan di meja",
    value:
      "natural seated product demonstration at a desk; include only the body areas allowed by the selected crop and source-supported device interactions",
  },
  {
    label: "Berdiri Santai Menghadap Kamera",
    value:
      "relaxed full-body editorial pose, standing upright with natural weight shift and hands lightly poised",
  },
  {
    label: "Gerakan Melangkah Santai (Candid Walk)",
    value:
      "candid walking motion looking slightly away from camera, dynamic fabric movement",
  },
  {
    label: "Sudut 3/4 Profil Pakaian",
    value:
      "editorial three-quarter angle showcasing garment profile, one hand gently in pocket",
  },
  {
    label: "Bersandar Santai pada Tiang / Dinding",
    value:
      "casual relaxed posture leaning gently against an architectural column, effortlessly stylish",
  },
];

export const LIGHTING_OPTIONS = [
  {
    label: "Cahaya Studio Rata & Terang (Katalog)",
    value:
      "soft diffused cinematic studio lighting, flattering even light on clothing textiles",
  },
  {
    label: "Sinar Matahari Hangat (Golden Hour)",
    value:
      "natural warm golden hour sunlight streaming in at an angle, authentic sun-kissed highlights",
  },
  {
    label: "Cahaya Kontras Editorial (Dramatis)",
    value:
      "high-fashion directional editorial lighting with soft gentle shadow falloff",
  },
  {
    label: "Cahaya Alami Jendela (Airy)",
    value:
      "bright airy Scandinavian overcast daylight, clean true-to-life color rendering",
  },
];

export const COMPOSITION_OPTIONS: ShotOption[] = [
  ...FASHION_SHOT_OPTIONS,
  {
    label: "Celana · Pinggang sampai Kaki",
    value: "waist-to-feet product photograph",
    coverage: "crop",
    framing:
      "Frame only from the waistband to the feet. Keep the complete trousers, both legs, hems and feet visible. Exclude the head, face, shoulders and chest. Do not widen to full body.",
    poseDirection:
      "Keep a natural stance with hands clear of the waistband and hems. Retain only source footwear where visible.",
  },
  {
    label: "Produk Utuh · Tanpa Orang",
    value: "complete product-only catalogue photograph",
    coverage: "crop",
    framing:
      "Show the complete product without people, body parts or mannequins. Preserve its actual geometry and leave safe margins.",
    poseDirection:
      "Use product arrangement only; ignore human pose directions.",
  },
  {
    label: "Produk di Meja · Sudut 3/4",
    value: "three-quarter tabletop product photograph",
    coverage: "crop",
    framing:
      "Frame the product on a simple table at a three-quarter angle. Exclude people and unsupported props; preserve visible source sides only.",
    poseDirection: "Keep the product stationary and unobstructed.",
  },
  {
    label: "Flat Lay · Tampak Atas",
    value: "overhead flat-lay product photograph",
    coverage: "crop",
    framing:
      "Use a top-down product-only composition on a flat surface. Keep actual edges, proportions and all selected parts visible.",
    poseDirection: "No person, hands or garment-model poses.",
  },
  {
    label: "Produk di Tangan · Tangan Saja",
    value: "hands-only product demonstration photograph",
    coverage: "crop",
    framing:
      "Show only the product and the hands needed to demonstrate it, using a supplied person/hand reference. Keep face, head and torso outside the frame. If no person reference is supplied, use a product-only display.",
    poseDirection:
      "Keep a natural grip without covering key product details; never widen the crop to show a model.",
  },
  {
    label: "Detail · Port / Tombol / Konektor",
    value: "macro product hardware detail photograph",
    coverage: "detail",
    framing:
      "Crop tightly to a source-visible port, button, connector or functional surface. Preserve exact dimensions and material appearance; do not reveal fabricated internals.",
    poseDirection: "Keep the product and camera stable; no face or full body.",
  },
  {
    label: "Kemasan dan Produk",
    value: "original packaging and product photograph",
    coverage: "crop",
    framing:
      "Show only the original source-visible packaging and product together with clear safe margins. Preserve actual labels and do not invent included accessories.",
    poseDirection: "Use a natural product arrangement without people.",
  },
  {
    label: "Produk Terpasang · Detail Pemasangan",
    value: "installed product close-up photograph",
    coverage: "detail",
    framing:
      "Show the source-supported installed product and only the necessary surrounding device or mounting area. Do not invent device compatibility, connectors or hidden mechanisms.",
    poseDirection:
      "Keep the fitting and alignment readable without adding a person.",
  },
];
export function getComposition(value: string) {
  return COMPOSITION_OPTIONS.find((option) => option.value === value);
}
