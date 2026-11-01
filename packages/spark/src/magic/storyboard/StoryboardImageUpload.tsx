import { useState } from "react";
import { SparkUpload } from "@evetry/ui/mobile";

export function storyboardImageFilename(src: string, stem: string): string {
  const extension = src.startsWith("data:image/jpeg;")
    ? "jpg"
    : src.startsWith("data:image/webp;")
      ? "webp"
      : "png";
  return `${stem}.${extension}`;
}

export async function readStoryboardImage(file: File): Promise<string> {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type))
    throw new Error("Gunakan gambar PNG, JPG, atau WebP.");
  const src = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Gambar tidak dapat dibaca."));
    reader.onload = () =>
      typeof reader.result === "string"
        ? resolve(reader.result)
        : reject(new Error("Gambar tidak valid."));
    reader.readAsDataURL(file);
  });
  const image = new Image();
  image.src = src;
  try {
    await image.decode();
  } catch {
    throw new Error("Gambar tidak dapat dimuat.");
  }
  return src;
}

export function StoryboardImageUpload({
  label,
  onImage,
  onError,
}: {
  label: string;
  onImage: (src: string) => void;
  onError: (message: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <SparkUpload
      label={label}
      description="PNG, JPG, atau WebP"
      accept="image/png,image/jpeg,image/webp"
      multiple={false}
      busy={busy}
      onFiles={(files) => {
        const file = files[0];
        if (!file) return;
        setBusy(true);
        void readStoryboardImage(file)
          .then(onImage)
          .catch((error: unknown) =>
            onError(
              error instanceof Error
                ? error.message
                : "Gambar tidak dapat dimuat.",
            ),
          )
          .finally(() => setBusy(false));
      }}
    />
  );
}
