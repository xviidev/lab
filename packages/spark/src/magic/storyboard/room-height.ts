import type { StoryboardRoomHeight } from "@evetry/core/storyboard";

export interface RoomHeightOption {
  value: StoryboardRoomHeight;
  label: string;
  description: string;
  prompt: string;
  shortScale: string;
}

export const ROOM_HEIGHT_OPTIONS: readonly RoomHeightOption[] = [
  {
    value: "standard",
    label: "Normal (2,8–3 m)",
    description: "Tinggi plafon standar hunian atau studio",
    shortScale: "standard ~2.8–3.0 m floor-to-ceiling room height",
    prompt:
      "Show realistic vertical room height (~2.8–3.0 m floor-to-ceiling) relative to a standing adult (~1.7 m), keeping floor, wall panels, doors and upper wall/ceiling proportion natural.",
  },
  {
    value: "tall",
    label: "Tinggi (3,5–4 m)",
    description: "Ruangan lega dengan dinding dan panel tinggi",
    shortScale: "tall ~3.5–4.0 m floor-to-ceiling room height",
    prompt:
      "Show a tall, airy room height (~3.5–4.0 m floor-to-ceiling) with tall vertical wall panels, drapes or upper wall space rising generously above head level while keeping realistic subject scale at floor level.",
  },
  {
    value: "double_height",
    label: "Sangat tinggi (4,5 m+)",
    description: "Plafon tinggi dramatis untuk ruang editorial luas",
    shortScale: "double-height 4.5 m+ floor-to-ceiling architectural volume",
    prompt:
      "Show a grand double-height room volume (4.5 m+ floor-to-ceiling) with expansive upper walls rising high above the subject while keeping true-to-life human and product scale at floor level.",
  },
  {
    value: "compact",
    label: "Rendah / intim (2,4 m)",
    description: "Plafon lebih dekat di atas kepala, terasa akrab",
    shortScale: "compact ~2.4 m floor-to-ceiling room height",
    prompt:
      "Show an intimate ~2.4 m floor-to-ceiling room height with the upper wall trim or ceiling line closer above a standing adult's head, keeping realistic human-to-architecture proportions.",
  },
  {
    value: "auto",
    label: "Sesuai foto / framing",
    description: "Ikuti skala vertikal referensi dan crop",
    shortScale: "proportional visible floor-to-ceiling room height matching the reference",
    prompt:
      "Maintain proportional visible room height and floor-to-upper-wall vertical scale relative to the subject inside the chosen crop.",
  },
];

export function getRoomHeightOption(
  value?: StoryboardRoomHeight,
): RoomHeightOption {
  return (
    ROOM_HEIGHT_OPTIONS.find((option) => option.value === value) ??
    ROOM_HEIGHT_OPTIONS[0]
  );
}

export function roomHeightPrompt(
  value?: StoryboardRoomHeight,
  context: "master" | "frame" | "frame-lock" | "sheet" = "master",
): string {
  const option = getRoomHeightOption(value);
  if (context === "frame-lock") {
    return `VISIBLE ROOM HEIGHT: Preserve the MASTER PHOTO's ${option.shortScale} and human-to-wall vertical scale within this frame's selected crop. Do not shrink the subject or zoom out past the crop just to reveal the ceiling.`;
  }
  if (context === "sheet") {
    return `VISIBLE ROOM HEIGHT — ALL PANELS: Preserve a consistent ${option.shortScale} and vertical wall-to-floor scale relative to the subject across every panel, applying only each panel's chosen crop.`;
  }
  return `VISIBLE ROOM HEIGHT: ${option.prompt} Apply this vertical scale naturally within the selected crop without shrinking the subject or zooming out past the requested framing.`;
}
