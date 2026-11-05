import {
  createStoryboardDirection,
  type StoryboardFrame,
  type StoryboardDirection,
} from "@evetry/core/storyboard";
import type { CuratedProduct } from "@evetry/core/types";
import { Button } from "@evetry/ui/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@evetry/ui/components/ui/collapsible";
import { FieldGroup } from "@evetry/ui/components/ui/field";
import {
  SparkChoice,
  SparkCounter,
  SparkOptions,
  SparkSettingsSection,
  SparkPanel,
  SparkTextField,
} from "@evetry/ui/mobile";
import { Camera } from "lucide-react";
import { MOTION_PRESETS } from "./motion-presets";
import { StoryboardVisualControls } from "./StoryboardVisualControls";
import {
  resolveStoryboardFrameBriefs,
  storyboardTemplateWardrobePrompt,
} from "./storyboard-templates";
import { StoryboardBackgroundReference } from "./StoryboardBackgroundReference";
import type { StoryboardBackgroundPhoto } from "./background-photos";
import { storyboardRearPhotos } from "./rear-reference";

export function StoryboardFrameControls({
  frame: savedFrame,
  products,
  previousDirection,
  onChange,
  onApplyAll,
  onError,
  frameNumber,
  backgroundPhotos = [],
}: {
  frame: StoryboardFrame;
  products: CuratedProduct[];
  previousDirection?: StoryboardDirection;
  onChange: (change: Partial<StoryboardFrame>) => void;
  onApplyAll: (direction: StoryboardDirection) => void;
  onError: (message: string) => void;
  frameNumber: number;
  backgroundPhotos?: readonly StoryboardBackgroundPhoto[];
}) {
  const frame = resolveStoryboardFrameBriefs(savedFrame);
  const startSource =
    frame.backgroundOverride?.trim() ||
    frame.backgroundReference ||
    Boolean(storyboardTemplateWardrobePrompt(frame)) ||
    frame.rearReference
      ? "derived"
      : (frame.startSource ?? (frame.startImageUrl ? "derived" : "primary"));
  return (
    <SparkPanel title={`Frame ${frameNumber} · ${frame.title}`} rows>
      <SparkSettingsSection
        title="Gerakan klip"
        summary={`${frame.seconds} detik · ${MOTION_PRESETS.find((preset) => preset.value === frame.motionPreset)?.label ?? "Arahan manual"}`}
      >
        <div className="grid gap-4 @sm/field-group:grid-cols-2">
          <SparkTextField
            label="Judul klip"
            value={frame.title}
            maxLength={120}
            onChange={(title) => onChange({ title })}
          />
          <SparkCounter
            label="Durasi klip (detik)"
            value={frame.seconds}
            min={1}
            max={20}
            onChange={(seconds) => onChange({ seconds: Math.round(seconds) })}
          />
        </div>
        <SparkChoice
          label="Gerakan kamera"
          value={frame.motionPreset}
          options={[{ value: "", label: "Arahan manual" }, ...MOTION_PRESETS]}
          icon={<Camera />}
          onChange={(motionPreset) => onChange({ motionPreset })}
        />
        <SparkTextField
          label="Arahan pergerakan"
          value={frame.motion}
          maxLength={2000}
          multiline
          onChange={(motion) => onChange({ motion })}
        />
      </SparkSettingsSection>
      <SparkSettingsSection
        title="Komposisi frame"
        summary={`${startSource === "primary" ? "Foto utama" : "Gambar frame"} · ${frame.keyframeMode === "start_end" ? "Awal dan akhir" : "Gambar awal"}`}
      >
        {frame.rearReference && (
          <SparkChoice
            label="Foto referensi belakang"
            value={JSON.stringify([
              frame.rearReference.productId,
              frame.rearReference.photoId,
            ])}
            options={storyboardRearPhotos(products)}
            onChange={(value) => {
              const photo = storyboardRearPhotos(products).find(
                (photo) => photo.value === value,
              );
              if (photo)
                onChange({
                  rearReference: photo.reference,
                  focusProductId: photo.reference.productId,
                });
            }}
          />
        )}
        <SparkOptions
          label="Batas area tubuh"
          value={frame.bodyFraming ?? "auto"}
          options={[
            { value: "auto", label: "Sesuai komposisi" },
            { value: "waist_down", label: "Pinggang ke bawah" },
            { value: "full_body", label: "Seluruh badan" },
          ]}
          onChange={(value) =>
            onChange({
              bodyFraming:
                value !== "auto"
                  ? (value as StoryboardFrame["bodyFraming"])
                  : undefined,
            })
          }
        />
        <SparkOptions
          label="Gambar awal klip"
          value={startSource}
          options={[
            ...(!frame.rearReference
              ? [{ value: "primary", label: "Pakai foto utama" }]
              : []),
            { value: "derived", label: "Buat gambar frame" },
          ]}
          onChange={(value) =>
            onChange({ startSource: value as "primary" | "derived" })
          }
        />
        <SparkOptions
          label="Mode video"
          value={frame.keyframeMode}
          options={[
            { value: "start_only", label: "Dari gambar awal" },
            { value: "start_end", label: "Gambar awal dan akhir" },
          ]}
          onChange={(value) =>
            onChange({ keyframeMode: value as StoryboardFrame["keyframeMode"] })
          }
        />
        <SparkTextField
          label="Komposisi gambar awal"
          value={frame.visual}
          maxLength={2000}
          multiline
          onChange={(visual) => onChange({ visual })}
        />
        {frame.keyframeMode === "start_end" && (
          <SparkTextField
            label="Pose atau komposisi akhir"
            value={frame.endVisual}
            maxLength={2000}
            multiline
            onChange={(endVisual) => onChange({ endVisual })}
          />
        )}
        <Collapsible>
          <CollapsibleTrigger>Pengaturan visual klip</CollapsibleTrigger>
          <CollapsibleContent>
            <FieldGroup className="pt-3">
              <p className="text-sm text-muted-foreground">
                Latar mengikuti foto utama. Isi perubahan latar hanya jika frame
                ini memang membutuhkan latar berbeda.
              </p>
              <SparkTextField
                label="Perubahan latar frame ini (opsional)"
                value={frame.backgroundOverride ?? ""}
                placeholder="Kosongkan untuk mengikuti foto utama"
                maxLength={2000}
                multiline
                onChange={(backgroundOverride) =>
                  onChange({ backgroundOverride })
                }
              />
              <StoryboardBackgroundReference
                photos={backgroundPhotos}
                value={frame.backgroundReference}
                frameNumber={frameNumber}
                onChange={(backgroundReference) =>
                  onChange({ backgroundReference })
                }
                onError={onError}
              />
              <StoryboardVisualControls
                shot={frame}
                products={products}
                onChange={onChange}
                lockEnvironment
              />
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  onClick={() =>
                    onApplyAll(frame.direction ?? createStoryboardDirection())
                  }
                >
                  Terapkan visual ke semua klip
                </Button>
                {previousDirection && (
                  <Button
                    variant="ghost"
                    onClick={() =>
                      onChange({
                        direction: structuredClone(previousDirection),
                      })
                    }
                  >
                    Salin visual klip sebelumnya
                  </Button>
                )}
                {frame.direction && (
                  <Button
                    variant="ghost"
                    onClick={() =>
                      onChange({ direction: undefined, focusProductId: null })
                    }
                  >
                    Ikuti visual foto utama
                  </Button>
                )}
              </div>
            </FieldGroup>
          </CollapsibleContent>
        </Collapsible>
      </SparkSettingsSection>
    </SparkPanel>
  );
}
