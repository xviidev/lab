/**
 * Utilities for extracting image files from clipboard events, data transfers,
 * and the asynchronous navigator.clipboard API.
 */

export function isImageClipboardSupported(): boolean {
  return (
    typeof navigator !== "undefined" &&
    Boolean(navigator.clipboard && typeof navigator.clipboard.read === "function")
  );
}

/**
 * Extract image files from DataTransfer (used in paste events and drag-and-drop).
 */
export function extractImageFilesFromDataTransfer(
  dataTransfer: DataTransfer | null | undefined,
): File[] {
  if (!dataTransfer) return [];
  const files: File[] = [];
  const seen = new Set<string>();

  const addFile = (file: File) => {
    const key = `${file.name}-${file.size}-${file.type}`;
    if (!seen.has(key)) {
      seen.add(key);
      files.push(file);
    }
  };

  // 1. Check dataTransfer.items (standard for copied bitmaps & screenshots)
  if (dataTransfer.items && dataTransfer.items.length > 0) {
    for (let i = 0; i < dataTransfer.items.length; i++) {
      const item = dataTransfer.items[i];
      if (item.kind === "file" && item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) addFile(file);
      }
    }
  }

  // 2. Check dataTransfer.files (files copied from File Explorer / desktop)
  if (dataTransfer.files && dataTransfer.files.length > 0) {
    for (let i = 0; i < dataTransfer.files.length; i++) {
      const file = dataTransfer.files[i];
      if (
        file.type.startsWith("image/") ||
        /\.(?:png|jpe?g|webp|gif|bmp|avif)$/i.test(file.name)
      ) {
        addFile(file);
      }
    }
  }

  return files;
}

/**
 * Convert a base64 or raw data:image URL to a File object.
 */
export async function dataUrlToImageFile(
  dataUrl: string,
  filename = `tempel-${Date.now()}.png`,
): Promise<File | null> {
  if (!dataUrl.startsWith("data:image/")) return null;
  try {
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    return new File([blob], filename, { type: blob.type || "image/png" });
  } catch {
    return null;
  }
}

/**
 * Extract image files from a ClipboardEvent. Checks items, files, and fallback data URLs.
 */
export async function extractImageFilesFromClipboardEvent(
  event: ClipboardEvent,
): Promise<File[]> {
  const directFiles = extractImageFilesFromDataTransfer(event.clipboardData);
  if (directFiles.length > 0) return directFiles;

  // Fallback: check if the pasted text is a data:image/... URL
  const pastedText = event.clipboardData?.getData("text/plain")?.trim();
  if (pastedText && pastedText.startsWith("data:image/")) {
    const file = await dataUrlToImageFile(pastedText);
    if (file) return [file];
  }

  return [];
}

/**
 * Read image files directly from system clipboard via navigator.clipboard.read().
 */
export async function readImageFilesFromClipboard(): Promise<File[]> {
  if (!isImageClipboardSupported()) {
    throw new Error(
      "Clipboard API tidak didukung pada peramban ini. Gunakan tombol pintas Ctrl+V.",
    );
  }

  let items: ClipboardItem[];
  try {
    items = await navigator.clipboard.read();
  } catch {
    throw new Error(
      "Tidak dapat membaca clipboard. Berikan izin akses clipboard atau gunakan tombol pintas Ctrl+V.",
    );
  }

  const files: File[] = [];
  for (const item of items) {
    const imageType = item.types.find((t) => t.startsWith("image/"));
    if (imageType) {
      const blob = await item.getType(imageType);
      const ext =
        imageType === "image/jpeg"
          ? "jpg"
          : imageType === "image/webp"
            ? "webp"
            : "png";
      const file = new File([blob], `tempel-${Date.now()}.${ext}`, {
        type: imageType,
      });
      files.push(file);
    }
  }

  if (files.length === 0) {
    throw new Error(
      "Clipboard tidak berisi gambar. Salin foto terlebih dahulu lalu coba lagi.",
    );
  }

  return files;
}
