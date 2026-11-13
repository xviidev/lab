import {
  createStoryboardDirection,
  type StoryboardFrame,
  type StoryboardDirection,
  type StoryboardRoomHeight,
} from "@evetry/core/storyboard";
import type { CuratedProduct } from "@evetry/core/types";
import { Button } from "@evetry/ui/components/ui/button";
import {
  SparkChoice,
  SparkCounter,
  SparkOptions,
  SparkSettingsSection,
  SparkPanel,
  SparkTextField,
} from "@evetry/ui/mobile";
import { ArrowUpDown, Camera } from "lucide-react";
import { MOTION_PRESETS } from "./motion-presets";
import { StoryboardVisualControls } from "./StoryboardVisualControls";
import {
  resolveStoryboardFrameBriefs,
  storyboardTemplateWardrobePrompt,
} from "./storyboard-templates";
import { StoryboardBackgroundReference } from "./StoryboardBackgroundReference";
import {
  usesManualFrameRoomHeight,
  type StoryboardBackgroundPhoto,
} from "./background-photos";
import { storyboardRearPhotos } from "./rear-reference";
import { ROOM_HEIGHT_OPTIONS, getRoomHeightOption } from "./room-height";

export function StoryboardFrameControls({
  frame: savedFrame,
  products,
  previousDirection,
  primaryDirection,
  primaryFocusProductId,
  hasModel = true,
  globalRoomHeight = "standard",
  onChange,
  onApplyAll,
  onError,
  frameNumber,
  isLastFrame = false,
  backgroundPhotos = [],
}: {
  frame: StoryboardFrame;
  products: CuratedProduct[];
  previousDirection?: StoryboardDirection;
  primaryDirection?: StoryboardDirection;
  primaryFocusProductId?: string | null;
  hasModel?: boolean;
  globalRoomHeight?: StoryboardRoomHeight;
  onChange: (change: Partial<StoryboardFrame>) => void;
  onApplyAll: (direction: StoryboardDirection) => void;
  onError: (message: string) => void;
  frameNumber: number;
  isLastFrame?: boolean;
  backgroundPhotos?: readonly StoryboardBackgroundPhoto[];
}) {
  const frame = resolveStoryboardFrameBriefs(savedFrame);
  const openingImage = frame.openingImage;
  const imageOnly = frame.keyframeMode === "image_only";
  const startSource =
    openingImage ||
    frame.backgroundOverride?.trim() ||
    frame.backgroundReference ||
    Boolean(storyboardTemplateWardrobePrompt(frame)) ||
    frame.rearReference ||
    frameNumber === 1
      ? "derived"
      : frame.startSource === "previous_end"
        ? "previous_end"
        : "derived";
  return (
    <SparkPanel title={`Frame ${frameNumber} · ${frame.title}`} rows>
      {openingImage && (
        <SparkSettingsSection title={openingImage.title} summary={`${openingImage.seconds} detik · Gambar diam`}>
          <SparkCounter
            label="Durasi gambar (detik)"
            value={openingImage.seconds}
            min={1}
            max={20}
            onChange={(seconds) => onChange({ openingImage: { ...openingImage, seconds: Math.round(seconds) } })}
          />
        </SparkSettingsSection>
      )}
      <SparkSettingsSection
        title={imageOnly ? "Durasi gambar" : "Gerakan klip"}
        summary={`${frame.seconds} detik · ${imageOnly ? "Gambar diam" : MOTION_PRESETS.find((preset) => preset.value === frame.motionPreset)?.label ?? "Arahan manual"}`}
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
        {!imageOnly && <>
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
        </>}
      </SparkSettingsSection>
      <SparkSettingsSection
        title="Komposisi frame"
        summary={`${startSource === "previous_end" ? "Akhir klip sebelumnya" : "Gambar frame"} · ${imageOnly ? "Gambar diam" : frame.keyframeMode === "chain_to_next" ? "Rantai transisi" : frame.keyframeMode === "start_end" ? "Awal dan akhir" : "Bertahan di gaya ini"}`}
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
        {!frame.openingImage && frameNumber > 1 && (
          <SparkOptions
            label="Gambar awal klip"
            value={startSource}
            options={[
              ...(!frame.rearReference
                ? [{ value: "previous_end", label: "Akhir klip sebelumnya" }]
                : []),
              { value: "derived", label: "Buat gambar frame baru" },
            ]}
            onChange={(value) =>
              onChange({ startSource: value as "derived" | "previous_end" })
            }
          />
        )}
        {!frame.openingImage && <SparkOptions
          label="Jenis klip"
          value={frame.keyframeMode}
          options={[
            ...(!isLastFrame
              ? [{ value: "chain_to_next", label: "Bersambung ke frame berikutnya (Rantai transisi)" }]
              : []),
            { value: "start_only", label: "Bertahan di gaya ini (Tanpa morphing)" },
            { value: "start_end", label: "Awal & akhir mandiri di klip ini" },
            { value: "image_only", label: "Gambar diam" },
          ]}
          onChange={(value) =>
            onChange({ keyframeMode: value as StoryboardFrame["keyframeMode"] })
          }
        />}
        <SparkTextField
          label="Komposisi gambar awal"
          value={frame.visual}
          placeholder={
            startSource === "previous_end"
              ? "Otomatis mengikuti gambar akhir klip sebelumnya (opsional)"
              : undefined
          }
          maxLength={2000}
          multiline
          onChange={(visual) => onChange({ visual })}
        />
        {frame.keyframeMode === "start_end" && (
          <SparkTextField
            label="Pose atau komposisi akhir"
            value={frame.endVisual}
            placeholder="Target pose akhir pada klip ini"
            maxLength={2000}
            multiline
            onChange={(endVisual) => onChange({ endVisual })}
          />
        )}
      </SparkSettingsSection>
      <SparkSettingsSection
        title="Pengaturan visual klip"
        summary={
          frame.direction
            ? "Pengaturan khusus frame"
            : "Mengikuti pengaturan Step 1"
        }
      >
        <p className="text-sm text-muted-foreground">
          Latar dan arahan visual mengikuti Step 1. Isi perubahan di sini hanya
          jika frame ini membutuhkan pengaturan berbeda.
        </p>
        <SparkTextField
          label="Perubahan latar frame ini (opsional)"
          value={frame.backgroundOverride ?? ""}
          placeholder="Kosongkan untuk mengikuti foto utama"
          maxLength={2000}
          multiline
          onChange={(backgroundOverride) => onChange({ backgroundOverride })}
        />
        <StoryboardBackgroundReference
          photos={backgroundPhotos}
          value={frame.backgroundReference}
          frameNumber={frameNumber}
          onChange={(backgroundReference, presetRoomHeight) =>
            onChange({
              backgroundReference,
              ...(presetRoomHeight
                ? { roomHeight: presetRoomHeight }
                : !backgroundReference && !frame.backgroundOverride?.trim()
                  ? { roomHeight: undefined }
                  : {}),
            })
          }
          onError={onError}
        />
        {usesManualFrameRoomHeight({
          backgroundReference: frame.backgroundReference,
          backgroundPhotos,
          backgroundOverride: frame.backgroundOverride,
        }) && (
          <SparkChoice
            label="Tinggi ruangan tampak"
            value={frame.roomHeight ?? ""}
            options={[
              {
                value: "",
                label: `Ikuti foto utama (${getRoomHeightOption(globalRoomHeight).label})`,
              },
              ...ROOM_HEIGHT_OPTIONS,
            ]}
            icon={<ArrowUpDown />}
            onChange={(value) =>
              onChange({
                roomHeight: value
                  ? (value as StoryboardRoomHeight)
                  : undefined,
              })
            }
          />
        )}
        <StoryboardVisualControls
          shot={{
            ...frame,
            focusProductId:
              frame.focusProductId ?? primaryFocusProductId ?? null,
            direction: frame.direction ?? primaryDirection,
          }}
          products={products}
          hasModel={hasModel}
          onChange={onChange}
          lockEnvironment
        />
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={() =>
              onApplyAll(
                frame.direction ??
                  primaryDirection ??
                  createStoryboardDirection(),
              )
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
      </SparkSettingsSection>
    </SparkPanel>
  );
}
