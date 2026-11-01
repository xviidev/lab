import { readStoryboardImage } from "./StoryboardImageUpload";

export interface StoryboardBackgroundPhoto {
  id: string;
  label: string;
  src: string;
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
