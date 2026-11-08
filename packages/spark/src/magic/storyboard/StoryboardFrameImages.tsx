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
  if (
    !frame.videoStartImageUrl &&
    !frame.requiresStartImage &&
    !frame.endImagePrompt
  )
    return null;
  return (
    <SparkPanel title="Arsip frame" description="Opsional">
      {(frame.videoStartImageUrl || frame.requiresStartImage) && (
        <div className="flex min-w-0 flex-col gap-2">
          <h4 className="text-sm font-medium">Gambar awal</h4>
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
