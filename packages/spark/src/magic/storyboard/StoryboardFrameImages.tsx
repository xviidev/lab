import type { StoryboardFrame } from "@evetry/core/storyboard";
import { SparkPanel } from "@evetry/ui/mobile";
import { ProductReferenceResult } from "../shared/ProductReferences";
import {
  StoryboardImageUpload,
  storyboardImageFilename,
} from "./StoryboardImageUpload";
import type { buildStoryboard } from "./storyboard-engine";

export function StoryboardFrameImages({
  frame,
  index,
  onChange,
  onError,
}: {
  frame: ReturnType<typeof buildStoryboard>["frames"][number];
  index: number;
  onChange: (change: Partial<StoryboardFrame>) => void;
  onError: (message: string) => void;
}) {
  const openingImage = frame.openingImage;
  if (
    !openingImage &&
    !frame.videoStartImageUrl &&
    !frame.requiresStartImage &&
    frame.startSource !== "previous_end" &&
    !frame.endImagePrompt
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
              filename={storyboardImageFilename(openingImage.imageUrl, `frame-${index + 1}-pembuka`)}
            />
          )}
          <StoryboardImageUpload
            label={openingImage.imageUrl ? "Ganti gambar pembuka" : "Unggah gambar pembuka"}
            onError={onError}
            onImage={(imageUrl) => onChange({ openingImage: { ...openingImage, imageUrl } })}
          />
        </div>
      )}
      {(frame.videoStartImageUrl || frame.requiresStartImage || frame.startSource === "previous_end") && (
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
          {frame.requiresStartImage && (
            <StoryboardImageUpload
              label={
                frame.startImageUrl ? "Ganti gambar awal" : "Unggah gambar awal"
              }
              onError={onError}
              onImage={(startImageUrl) =>
                onChange({ startImageUrl, imageApprovalSignature: undefined })
              }
            />
          )}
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
    </SparkPanel>
  );
}
