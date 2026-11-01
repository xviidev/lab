export interface MotionPreset {
  value: string;
  label: string;
  description: string;
  /** English cinematic instruction injected into the video prompt */
  instruction: string;
}

export const MOTION_PRESETS: MotionPreset[] = [
  {
    value: "dolly-in",
    label: "Dolly Masuk",
    description: "Mendekat ke produk",
    instruction:
      "Slow forward camera push-in (dolly in) toward clearly resolved product detail. Stop before unresolved areas require invented texture or lettering. Keep fabric and product geometry stable; no zoom distortion.",
  },
  {
    value: "dolly-out",
    label: "Dolly Keluar",
    description: "Mundur dalam adegan yang sama",
    instruction:
      "Slow backward camera pull-out (dolly out), limited to product areas and environment already established by the supplied frames. Do not complete cropped product parts or invent off-frame scenery. Keep the product sharp throughout.",
  },
  {
    value: "orbit",
    label: "Orbit Halus",
    description: "Lengkung terbatas sesuai acuan",
    instruction:
      "A small, smooth orbital arc limited to product views clearly established by the supplied frames. If another side is not established, keep the viewing angle fixed. Preserve product shape, material texture and identity throughout the movement.",
  },
  {
    value: "tilt-down",
    label: "Tilt Turun",
    description: "Sapuan vertikal atas ke bawah",
    instruction:
      "Slow downward camera tilt across the product area already visible in the supplied frames. Stop before hidden, unclear or cropped parts enter view; do not complete the silhouette.",
  },
  {
    value: "pan-reveal",
    label: "Pan Samping",
    description: "Sapuan horizontal ke sisi",
    instruction:
      "Slow horizontal camera pan across the existing visible product area, keeping the same supported side facing the camera. Do not uncover hidden sides or cropped parts. Keep the product in sharp focus.",
  },
  {
    value: "static-micro",
    label: "Statis · Micro",
    description: "Kamera diam terkunci",
    instruction:
      "Locked-off static camera. Subtle ambient motion only: gentle fabric drape physics or natural breathing pose. Preserve exact product geometry; no camera movement.",
  },
  {
    value: "rack-focus",
    label: "Rack Focus",
    description: "Fokus foreground ke produk",
    instruction:
      "Shift focus gently between existing visible product details. Do not add a foreground element or change the background focus. No camera movement; subject remains stationary.",
  },
];

export function getMotionPreset(value: string): MotionPreset | undefined {
  return MOTION_PRESETS.find((p) => p.value === value);
}
