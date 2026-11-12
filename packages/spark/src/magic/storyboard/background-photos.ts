import type {
  StoryboardBackgroundReference,
  StoryboardRoomHeight,
} from "@evetry/core/storyboard";
import { readStoryboardImage } from "./StoryboardImageUpload";

export interface StoryboardBackgroundPhoto {
  id: string;
  label: string;
  src: string;
  roomHeight?: StoryboardRoomHeight;
}

export function findStoryboardBackgroundPreset(
  reference: StoryboardBackgroundReference | undefined,
  photos: readonly StoryboardBackgroundPhoto[],
): StoryboardBackgroundPhoto | undefined {
  return reference?.presetId
    ? photos.find((photo) => photo.id === reference.presetId)
    : undefined;
}

export function usesManualFrameRoomHeight(options: {
  backgroundReference?: StoryboardBackgroundReference;
  backgroundPhotos: readonly StoryboardBackgroundPhoto[];
  backgroundOverride?: string;
}): boolean {
  if (options.backgroundOverride?.trim()) return true;
  if (!options.backgroundReference) return false;
  return !findStoryboardBackgroundPreset(
    options.backgroundReference,
    options.backgroundPhotos,
  );
}

export async function loadStoryboardBackgroundPhoto(
  photo: StoryboardBackgroundPhoto,
  signal?: AbortSignal,
) {
  const response = await fetch(photo.src, { credentials: "omit", signal });
  if (!response.ok)
    throw new Error(`Foto latar ${photo.label} tidak dapat dimuat.`);
  const blob = await response.blob();
  const imageUrl = await readStoryboardImage(
    new File([blob], photo.label, { type: blob.type }),
  );
  return { presetId: photo.id, imageUrl };
}
