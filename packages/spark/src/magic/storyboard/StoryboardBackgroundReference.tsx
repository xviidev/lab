import type { StoryboardBackgroundReference as BackgroundReference } from "@evetry/core/storyboard";
import { useEffect, useRef, useState } from "react";
import { Button } from "@evetry/ui/components/ui/button";
import { FieldGroup } from "@evetry/ui/components/ui/field";
import { SparkOptions } from "@evetry/ui/mobile";
import { ProductReferenceResult } from "../shared/ProductReferences";
import {
  StoryboardImageUpload,
  storyboardImageFilename,
} from "./StoryboardImageUpload";
import {
  loadStoryboardBackgroundPhoto,
  type StoryboardBackgroundPhoto,
} from "./background-photos";

export function StoryboardBackgroundReference({
  value,
  onChange,
  onError,
  frameNumber,
  photos = [],
}: {
  value?: BackgroundReference;
  onChange: (value: BackgroundReference | undefined) => void;
  onError: (message: string) => void;
  frameNumber?: number;
  photos?: readonly StoryboardBackgroundPhoto[];
}) {
  const [busy, setBusy] = useState(false);
  const revision = useRef(0);
  const controller = useRef<AbortController | null>(null);
  const cancel = () => {
    revision.current += 1;
    controller.current?.abort();
  };
  useEffect(() => () => cancel(), []);
  const select = async (id: string) => {
    const photo = photos.find((item) => item.id === id);
    if (!photo) return;
    cancel();
    const sequence = revision.current;
    const request = new AbortController();
    controller.current = request;
    setBusy(true);
    onError("");
    try {
      const result = await loadStoryboardBackgroundPhoto(photo, request.signal);
      if (sequence === revision.current) onChange(result);
    } catch (error) {
      if (sequence === revision.current && !request.signal.aborted)
        onError(
          error instanceof Error
            ? error.message
            : "Foto latar tidak dapat dimuat.",
        );
    } finally {
      if (sequence === revision.current) setBusy(false);
    }
  };
  const name = frameNumber
    ? `FRAME ${frameNumber} BACKGROUND`
    : "BACKGROUND REFERENCE";
  return (
    <FieldGroup>
      <SparkOptions
        label="Sumber latar"
        value={value ? "photo" : "settings"}
        options={[
          {
            value: "settings",
            label: frameNumber ? "Foto utama / arahan" : "Pengaturan latar",
          },
          { value: "photo", label: "Foto referensi" },
        ]}
        onChange={(mode) => {
          cancel();
          setBusy(false);
          onChange(mode === "photo" ? {} : undefined);
        }}
      />
      {value && (
        <>
          {photos.length > 0 && (
            <SparkOptions
              label="Pilihan foto latar"
              appearance="photos"
              photoAspectRatio="16 / 9"
              value={value.presetId}
              options={photos.map((photo) => ({
                value: photo.id,
                label: photo.label,
                image: photo.src,
              }))}
              onChange={(id) => {
                void select(id);
              }}
            />
          )}
          {busy && (
            <p role="status" className="text-sm text-muted-foreground">
              Menyiapkan foto latar…
            </p>
          )}
          <p className="text-sm text-muted-foreground">
            Sertakan foto sebagai {name} di aplikasi tujuan. Unggah ke Lab hanya
            jika ingin menyimpan salinan.
          </p>
          {value.imageUrl && (
            <ProductReferenceResult
              sheet={value.imageUrl}
              imageLabel="foto latar"
              filename={storyboardImageFilename(
                value.imageUrl,
                frameNumber
                  ? `frame-${frameNumber}-background`
                  : "background-reference",
              )}
            />
          )}
          <StoryboardImageUpload
            label={
              value.imageUrl
                ? "Ganti arsip foto latar"
                : "Arsipkan foto latar (opsional)"
            }
            onError={onError}
            onImage={(imageUrl) => {
              cancel();
              setBusy(false);
              onChange({ imageUrl });
            }}
          />
          {value.imageUrl && (
            <Button
              variant="ghost"
              onClick={() => {
                cancel();
                setBusy(false);
                onChange({});
              }}
            >
              Hapus arsip foto latar
            </Button>
          )}
        </>
      )}
    </FieldGroup>
  );
}
