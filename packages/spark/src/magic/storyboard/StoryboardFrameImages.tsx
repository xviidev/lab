import type { StoryboardFrame } from "@evetry/core/storyboard";
import { SparkPanel } from "@evetry/ui/mobile";
import { ProductReferenceResult } from "../shared/ProductReferences";
import {
  StoryboardImageUpload,
  storyboardImageFilename,
} from "./StoryboardImageUpload";
import type { buildStoryboard } from "./storyboard-engine";
import { useEffect, useState } from "react";

async function renderFrameInterpolationSheet(
  startSrc: string,
  endSrc: string,
  startLabel = "START FRAME",
  endLabel = "END FRAME",
): Promise<string> {
  const img1 = new Image();
  const img2 = new Image();
  img1.crossOrigin = "anonymous";
  img2.crossOrigin = "anonymous";

  await Promise.all([
    new Promise<void>((res, rej) => {
      img1.onload = () => res();
      img1.onerror = () => rej(new Error("Gagal memuat gambar awal."));
      img1.src = startSrc;
    }),
    new Promise<void>((res, rej) => {
      img2.onload = () => res();
      img2.onerror = () => rej(new Error("Gagal memuat gambar akhir."));
      img2.src = endSrc;
    }),
  ]);

  const targetHeight = 1000;
  const aspect1 = img1.width / img1.height;
  const aspect2 = img2.width / img2.height;
  const w1 = Math.round(targetHeight * aspect1);
  const w2 = Math.round(targetHeight * aspect2);
  const gap = 24;
  const headerHeight = 72;
  const padding = 20;

  const canvas = document.createElement("canvas");
  canvas.width = w1 + w2 + gap + (padding * 2);
  canvas.height = targetHeight + headerHeight + padding;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Gagal inisialisasi canvas.");

  ctx.fillStyle = "#090d16";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const startX = padding;
  const endX = startX + w1 + gap;
  const contentY = headerHeight;

  ctx.drawImage(img1, startX, contentY, w1, targetHeight);
  ctx.drawImage(img2, endX, contentY, w2, targetHeight);

  ctx.lineWidth = 4;
  ctx.strokeStyle = "#2563eb";
  ctx.strokeRect(startX, contentY, w1, targetHeight);

  ctx.strokeStyle = "#10b981";
  ctx.strokeRect(endX, contentY, w2, targetHeight);

  ctx.font = "bold 20px system-ui, -apple-system, sans-serif";
  ctx.textBaseline = "middle";
  const badgePad = 16;
  const startBadgeWidth = Math.min(w1, Math.round(ctx.measureText(startLabel).width + badgePad * 2));
  const endBadgeWidth = Math.min(w2, Math.round(ctx.measureText(endLabel).width + badgePad * 2));

  // Label 1: Start Frame
  ctx.fillStyle = "#2563eb";
  ctx.fillRect(startX, 18, startBadgeWidth, 40);
  ctx.fillStyle = "#ffffff";
  ctx.fillText(startLabel, startX + badgePad, 38);

  // Label 2: End Frame
  ctx.fillStyle = "#10b981";
  ctx.fillRect(endX, 18, endBadgeWidth, 40);
  ctx.fillStyle = "#ffffff";
  ctx.fillText(endLabel, endX + badgePad, 38);

  return canvas.toDataURL("image/png");
}

export function StoryboardFrameImages({
  frame,
  index,
  frameModeEnabled = true,
  onChange,
  onError,
}: {
  frame: ReturnType<typeof buildStoryboard>["frames"][number];
  index: number;
  frameModeEnabled?: boolean;
  onChange: (change: Partial<StoryboardFrame>) => void;
  onError: (message: string) => void;
}) {
  const openingImage = frame.openingImage;

  const interpolationStart = frame.videoStartImageUrl;
  const interpolationEnd = frame.videoEndImageUrl;

  const [interpolationSheet, setInterpolationSheet] = useState<string>("");
  const interpolationKey = `${interpolationStart ?? ""}_${interpolationEnd ?? ""}_${frame.keyframeMode}_${frameModeEnabled}`;

  useEffect(() => {
    // Mode frame aktif = model video sudah mendukung slot start/end frame bawaan,
    // sehingga lembar komposit interpolasi manual tidak diperlukan.
    // Mode frame nonaktif = model video hanya menerima 1 gambar acuan,
    // sehingga lembar komposit (START FRAME & END FRAME) dibuat untuk dilampirkan.
    if (frameModeEnabled || !interpolationStart || !interpolationEnd) {
      setInterpolationSheet("");
      return;
    }

    let active = true;

    renderFrameInterpolationSheet(
      interpolationStart,
      interpolationEnd,
      "START FRAME",
      "END FRAME",
    )
      .then((dataUrl) => {
        if (active) setInterpolationSheet(dataUrl);
      })
      .catch((err) => {
        if (active) onError(err instanceof Error ? err.message : "Gagal merender interpolasi frame.");
      });

    return () => {
      active = false;
    };
  }, [
    interpolationKey,
    interpolationStart,
    interpolationEnd,
    frameModeEnabled,
    onError,
  ]);

  if (
    !openingImage &&
    !frame.videoStartImageUrl &&
    !frame.requiresStartImage &&
    frame.startSource !== "previous_end" &&
    !frame.endImagePrompt &&
    !frame.usesNextStartAsEnd &&
    !interpolationSheet
  )
    return null;

  return (
    <SparkPanel title="Arsip frame" description="Opsional">
      {openingImage && (
        <div className="flex min-w-0 flex-col gap-2">
          <h4 className="text-sm font-medium">{openingImage.title}</h4>
          {openingImage.imageUrl && (
            <ProductReferenceResult
              sheet={openingImage.imageUrl}
              imageLabel={openingImage.title}
              filename={storyboardImageFilename(
                openingImage.imageUrl,
                `frame-${index + 1}-pembuka`,
              )}
            />
          )}
          <StoryboardImageUpload
            label={
              openingImage.imageUrl
                ? "Ganti gambar pembuka"
                : "Unggah gambar pembuka"
            }
            onError={onError}
            onImage={(imageUrl) =>
              onChange({ openingImage: { ...openingImage, imageUrl } })
            }
          />
        </div>
      )}

      {(frame.videoStartImageUrl ||
        frame.requiresStartImage ||
        frame.startSource === "previous_end") && (
        <div className="flex min-w-0 flex-col gap-2">
          <h4 className="text-sm font-medium">Gambar awal</h4>
          {!frame.videoStartImageUrl && frame.startSource === "previous_end" && (
            <p className="text-sm text-muted-foreground">
              Otomatis memakai gambar akhir dari frame sebelumnya setelah diunggah.
            </p>
          )}
          {frame.videoStartImageUrl && (
            <ProductReferenceResult
              sheet={frame.videoStartImageUrl}
              imageLabel="gambar awal"
              filename={storyboardImageFilename(
                frame.videoStartImageUrl,
                `frame-${index + 1}-awal`,
              )}
            />
          )}
          <StoryboardImageUpload
            label={
              frame.startImageUrl ? "Ganti gambar awal" : "Unggah gambar awal"
            }
            onError={onError}
            onImage={(startImageUrl) =>
              onChange({ startImageUrl, imageApprovalSignature: undefined })
            }
          />
        </div>
      )}

      {frame.endImagePrompt && (
        <div className="flex min-w-0 flex-col gap-2">
          <h4 className="text-sm font-medium">Gambar akhir</h4>
          {frame.endImageUrl && (
            <ProductReferenceResult
              sheet={frame.endImageUrl}
              imageLabel="gambar akhir"
              filename={storyboardImageFilename(
                frame.endImageUrl,
                `frame-${index + 1}-akhir`,
              )}
            />
          )}
          <StoryboardImageUpload
            label={
              frame.endImageUrl ? "Ganti gambar akhir" : "Unggah gambar akhir"
            }
            onError={onError}
            onImage={(endImageUrl) =>
              onChange({ endImageUrl, imageApprovalSignature: undefined })
            }
          />
        </div>
      )}

      {frame.usesNextStartAsEnd && (
        <div className="flex min-w-0 flex-col gap-2">
          <h4 className="text-sm font-medium">Gambar akhir</h4>
          <p className="text-sm text-muted-foreground">
            {frame.videoEndImageUrl
              ? `Memakai gambar awal Frame ${index + 2}.`
              : `Gunakan gambar awal Frame ${index + 2}. Unggah di frame tersebut untuk melihatnya di sini.`}
          </p>
          {frame.videoEndImageUrl && (
            <ProductReferenceResult
              sheet={frame.videoEndImageUrl}
              imageLabel="gambar akhir"
              filename={storyboardImageFilename(
                frame.videoEndImageUrl,
                `frame-${index + 1}-akhir`,
              )}
            />
          )}
        </div>
      )}

      {/* Frame Interpolation Result in original ProductReferenceResult UI (hanya saat mode frame nonaktif) */}
      {!frameModeEnabled && interpolationSheet && (
        <div className="flex min-w-0 flex-col gap-2 pt-2 border-t border-border">
          <h4 className="text-sm font-medium">Gambar interpolasi</h4>
          <ProductReferenceResult
            sheet={interpolationSheet}
            imageLabel="gambar interpolasi"
            filename={`interpolasi-frame-${index + 1}.png`}
          />
        </div>
      )}
    </SparkPanel>
  );
}
