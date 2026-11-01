export { readLocalImage as readModelPhoto } from "@evetry/ui/lib/local-image";

export interface ModelPhotoSources {
  imageUrl: string | null;
  portraitUrl?: string;
  name?: string;
  description?: string;
}

export const MODEL_PHOTO_LAYOUT_VERSION = 4;

function loadModelReference(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const timeout = setTimeout(() => {
      image.onload = image.onerror = null;
      reject(new Error("Waktu memuat referensi model habis."));
    }, 12000);
    image.onload = () => {
      clearTimeout(timeout);
      if (!image.naturalWidth || !image.naturalHeight)
        reject(new Error("Referensi model tidak valid."));
      else resolve(image);
    };
    image.onerror = () => {
      clearTimeout(timeout);
      reject(new Error("Referensi model tidak dapat dimuat."));
    };
    image.src = src;
  });
}

/** Compose exact source pixels: portrait on the left, body on top right, model description on bottom right. */
export async function composeModelPhoto({
  imageUrl,
  portraitUrl,
  name,
  description,
}: ModelPhotoSources): Promise<string> {
  if (!imageUrl) throw new Error("Foto badan model belum tersedia.");
  if (!portraitUrl || portraitUrl === imageUrl) return imageUrl;
  if (
    ![portraitUrl, imageUrl].every(
      (src) =>
        /^\/models\/[\w.-]+$/.test(src) ||
        /^data:image\/(?:jpeg|png|webp);base64,/.test(src),
    )
  )
    throw new Error("Gunakan referensi model lokal.");
  const results = await Promise.allSettled([
    loadModelReference(portraitUrl),
    loadModelReference(imageUrl),
  ]);
  const failed = results.flatMap((result, index) =>
    result.status === "rejected"
      ? [index === 0 ? "potret wajah" : "badan tiga sisi"]
      : [],
  );
  if (failed.length)
    throw new Error(
      `Gagal memuat ${failed.join(" dan ")}. Referensi model tidak dibuat.`,
    );
  const images = results.map((result) => {
    if (result.status !== "fulfilled")
      throw new Error("Referensi model tidak lengkap.");
    return result.value;
  });
  const canvas = document.createElement("canvas");
  canvas.width = 2806;
  canvas.height = 1148;
  const context = canvas.getContext("2d");
  if (!context)
    throw new Error(
      "Referensi model tidak dapat digabungkan pada perangkat ini.",
    );
  context.fillStyle = "#FFFFFF";
  context.fillRect(0, 0, canvas.width, canvas.height);

  const margin = 32;
  const portraitWidth = 882;
  const gap = 44;
  const rightX = margin + portraitWidth + gap;
  const rightWidth = canvas.width - rightX - margin;
  const bodyHeight = 720;
  const descGap = 24;
  const descY = margin + bodyHeight + descGap;
  const descHeight = canvas.height - descY - margin;

  // Portrait panel
  context.strokeStyle = "#D6D3D1";
  context.lineWidth = 2;
  context.strokeRect(margin, margin, portraitWidth, canvas.height - margin * 2);
  context.fillStyle = "#111111";
  context.font = "bold 28px sans-serif";
  context.fillText("PORTRAIT · FACE IDENTITY", margin + 24, margin + 40);

  // Body panel
  context.strokeRect(rightX, margin, rightWidth, bodyHeight);
  context.fillText("BODY · FRONT / SIDE / BACK", rightX + 24, margin + 40);

  // Description panel
  context.strokeRect(rightX, descY, rightWidth, descHeight);
  context.fillText("MODEL DESCRIPTION", rightX + 24, descY + 40);
  if (name) {
    context.fillStyle = "#57534E";
    context.font = "20px sans-serif";
    context.fillText(name, rightX + 300, descY + 40);
  }
  if (description) {
    context.fillStyle = "#334155";
    context.font = "18px sans-serif";
    const words = description.split(" ");
    let line = "";
    let lineY = descY + 80;
    const maxLineW = rightWidth - 48;
    for (let i = 0; i < words.length; i++) {
      if (lineY > descY + descHeight - 16) break;
      const testLine = line + (line ? " " : "") + words[i];
      if (context.measureText(testLine).width > maxLineW && line) {
        context.fillText(line, rightX + 24, lineY);
        line = words[i];
        lineY += 26;
      } else {
        line = testLine;
      }
    }
    if (line && lineY <= descY + descHeight - 16) {
      context.fillText(line, rightX + 24, lineY);
    }
  }

  const panels = [
    { x: margin, y: margin + 60, width: portraitWidth, height: canvas.height - margin * 2 - 80 },
    { x: rightX, y: margin + 60, width: rightWidth, height: bodyHeight - 80 },
  ];

  images.forEach((image, index) => {
    const panel = panels[index];
    const scale = Math.min(
      (panel.width - 48) / image.naturalWidth,
      (panel.height - 20) / image.naturalHeight,
    );
    const width = image.naturalWidth * scale,
      height = image.naturalHeight * scale;
    context.drawImage(
      image,
      panel.x + (panel.width - width) / 2,
      panel.y + (panel.height - height) / 2,
      width,
      height,
    );
  });
  return canvas.toDataURL("image/png");
}
