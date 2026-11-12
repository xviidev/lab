import type {
  StoryboardBackgroundReference as BackgroundReference,
  StoryboardRoomHeight,
} from "@evetry/core/storyboard";
import { ImagePlus, Search, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Alert } from "@evetry/ui/components/ui/alert";
import { Button } from "@evetry/ui/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyHeader,
  EmptyTitle,
} from "@evetry/ui/components/ui/empty";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldSet,
  FieldTitle,
} from "@evetry/ui/components/ui/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@evetry/ui/components/ui/input-group";
import { RadioGroup, RadioGroupItem } from "@evetry/ui/components/ui/radio-group";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@evetry/ui/components/ui/tabs";
import { ProductReferenceResult } from "../shared/ProductReferences";
import {
  StoryboardImageUpload,
  storyboardImageFilename,
} from "./StoryboardImageUpload";
import {
  findStoryboardBackgroundPreset,
  loadStoryboardBackgroundPhoto,
  type StoryboardBackgroundPhoto,
} from "./background-photos";
import { getRoomHeightOption } from "./room-height";

interface BackgroundListItem {
  value: string;
  label: string;
  description?: string;
  image?: string;
}

type BackgroundTab = "photo" | "prompt";

export function StoryboardBackgroundReference({
  value,
  onChange,
  onError,
  frameNumber,
  photos = [],
  settingPreset,
  settingOptions = [],
  onSettingPresetChange,
}: {
  value?: BackgroundReference;
  onChange: (
    value: BackgroundReference | undefined,
    presetRoomHeight?: StoryboardRoomHeight,
  ) => void;
  onError: (message: string) => void;
  frameNumber?: number;
  photos?: readonly StoryboardBackgroundPhoto[];
  settingPreset?: string;
  settingOptions?: ReadonlyArray<{ value: string; label: string }>;
  onSettingPresetChange?: (settingPreset: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState("");
  const [photoSearch, setPhotoSearch] = useState("");
  const [promptSearch, setPromptSearch] = useState("");
  const hasPromptTab = settingOptions.length > 0;
  const sourceKind: BackgroundTab = value || !hasPromptTab ? "photo" : "prompt";
  const [tab, setTab] = useState<BackgroundTab>(sourceKind);
  const photoSearchId = useId();
  const promptSearchId = useId();
  const revision = useRef(0);
  const controller = useRef<AbortController | null>(null);
  const cancel = () => {
    revision.current += 1;
    controller.current?.abort();
  };
  const reportError = (message: string) => {
    setLocalError(message);
    onError(message);
  };
  useEffect(() => () => cancel(), []);
  useEffect(() => {
    setTab(sourceKind);
  }, [sourceKind]);

  const select = async (id: string) => {
    const photo = photos.find((item) => item.id === id);
    if (!photo) return;
    cancel();
    const sequence = revision.current;
    const request = new AbortController();
    controller.current = request;
    setBusy(true);
    reportError("");
    onChange({ presetId: photo.id }, photo.roomHeight);
    try {
      const result = await loadStoryboardBackgroundPhoto(photo, request.signal);
      if (sequence === revision.current) onChange(result, photo.roomHeight);
    } catch (error) {
      if (sequence === revision.current && !request.signal.aborted)
        reportError(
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
  const activePreset = findStoryboardBackgroundPreset(value, photos);
  const uploadedImageUrl =
    value?.imageUrl && !value.presetId ? value.imageUrl : undefined;
  const photoItems: BackgroundListItem[] = [
    ...(frameNumber
      ? [
          {
            value: "inherit",
            label: "Foto utama / ikuti Step 1",
            description: "Gunakan latar dari foto utama",
          },
        ]
      : []),
    ...photos.map((photo) => ({
      value: `preset:${photo.id}`,
      label: photo.label,
      image: photo.src,
      description: photo.roomHeight
        ? getRoomHeightOption(photo.roomHeight).label
        : "Foto latar bawaan",
    })),
    {
      value: "upload",
      label: "Unggah foto sendiri",
      description: "PNG, JPG, atau WebP dari perangkat",
    },
  ];
  const promptItems: BackgroundListItem[] = [
    ...settingOptions.map((option) => ({
      value: `setting:${option.value}`,
      label: option.label,
    })),
    ...(hasPromptTab &&
    settingPreset &&
    !settingOptions.some((option) => option.value === settingPreset)
      ? [
          {
            value: `setting:${settingPreset}`,
            label: "Latar kustom",
            description: settingPreset,
          },
        ]
      : []),
  ];

  const selectedPhotoValue = value
    ? value.presetId
      ? `preset:${value.presetId}`
      : "upload"
    : frameNumber
      ? "inherit"
      : "";
  const selectedPromptValue = !value
    ? settingPreset
      ? `setting:${settingPreset}`
      : settingOptions[0]
        ? `setting:${settingOptions[0].value}`
        : ""
    : "";

  const filterItems = (items: BackgroundListItem[], rawQuery: string) => {
    const query = rawQuery.trim().toLocaleLowerCase("id-ID");
    if (!query) return items;
    return items.filter(
      (option) =>
        option.label.toLocaleLowerCase("id-ID").includes(query) ||
        option.description?.toLocaleLowerCase("id-ID").includes(query),
    );
  };

  const filteredPhotos = filterItems(photoItems, photoSearch);
  const filteredPrompts = filterItems(promptItems, promptSearch);

  const renderItem = (option: BackgroundListItem) => (
    <FieldLabel key={option.value}>
      <Field orientation="horizontal">
        {option.image && (
          <img
            src={option.image}
            alt=""
            className="h-10 w-14 shrink-0 rounded-md object-cover"
          />
        )}
        {option.value === "upload" && (
          <div className="flex h-10 w-14 shrink-0 items-center justify-center rounded-md border bg-muted/40 text-muted-foreground">
            <ImagePlus className="size-4" aria-hidden="true" />
          </div>
        )}
        <FieldContent>
          <FieldTitle>{option.label}</FieldTitle>
          {option.description && (
            <FieldDescription>{option.description}</FieldDescription>
          )}
        </FieldContent>
        <RadioGroupItem value={option.value} aria-label={option.label} />
      </Field>
    </FieldLabel>
  );

  const renderSearch = (
    id: string,
    query: string,
    setQuery: (value: string) => void,
    label: string,
  ) => (
    <Field>
      <FieldLabel className="sr-only" htmlFor={id}>
        {label}
      </FieldLabel>
      <InputGroup>
        <InputGroupInput
          id={id}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Cari latar…"
          autoComplete="off"
          enterKeyHint="search"
        />
        <InputGroupAddon>
          <Search aria-hidden="true" />
        </InputGroupAddon>
        {query && (
          <InputGroupAddon align="inline-end">
            <InputGroupButton
              size="icon-sm"
              aria-label="Hapus pencarian"
              onClick={() => {
                setQuery("");
                document.getElementById(id)?.focus();
              }}
            >
              <X />
            </InputGroupButton>
          </InputGroupAddon>
        )}
      </InputGroup>
    </Field>
  );

  const photoContent = (
    <FieldGroup>
      {photoItems.length > 7 &&
        renderSearch(
          photoSearchId,
          photoSearch,
          setPhotoSearch,
          "Cari latar foto",
        )}
      <RadioGroup
        aria-label="Latar dengan foto"
        value={selectedPhotoValue}
        onValueChange={(raw) => {
          const next = String(raw);
          cancel();
          setBusy(false);
          reportError("");
          if (next === "inherit") {
            onChange(undefined);
            return;
          }
          if (next === "upload") {
            if (!value || value.presetId) onChange({});
            return;
          }
          if (next.startsWith("preset:")) {
            void select(next.slice("preset:".length));
          }
        }}
      >
        <FieldSet className="gap-3">
          {filteredPhotos.map(renderItem)}
        </FieldSet>
      </RadioGroup>
      {!filteredPhotos.length && (
        <Empty role="status">
          <EmptyHeader>
            <EmptyTitle>Latar tidak ditemukan</EmptyTitle>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="outline" onClick={() => setPhotoSearch("")}>
              Tampilkan semua
            </Button>
          </EmptyContent>
        </Empty>
      )}
      {localError && <Alert>{localError}</Alert>}
      {busy && (
        <p role="status" className="text-sm text-muted-foreground">
          Menyiapkan foto latar…
        </p>
      )}
      {activePreset && (
        <div className="flex flex-col gap-3">
          {activePreset.roomHeight && (
            <p className="text-sm text-muted-foreground">
              Tinggi ruangan bawaan preset:{" "}
              {getRoomHeightOption(activePreset.roomHeight).label} (
              {getRoomHeightOption(activePreset.roomHeight).description}).
            </p>
          )}
          {value?.imageUrl && (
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
        </div>
      )}
      {selectedPhotoValue === "upload" && (
        <div className="flex flex-col gap-3">
          <StoryboardImageUpload
            label={uploadedImageUrl ? "Ganti foto latar" : "Unggah foto latar"}
            onError={reportError}
            onImage={(imageUrl) => {
              cancel();
              setBusy(false);
              reportError("");
              onChange({ imageUrl });
            }}
          />
          <p className="text-sm text-muted-foreground">
            Foto dipakai sebagai {name} di aplikasi tujuan. Jika tidak diunggah
            di sini, sertakan {name} langsung saat generate.
          </p>
          {uploadedImageUrl && (
            <>
              <ProductReferenceResult
                sheet={uploadedImageUrl}
                imageLabel="foto latar"
                filename={storyboardImageFilename(
                  uploadedImageUrl,
                  frameNumber
                    ? `frame-${frameNumber}-background`
                    : "background-reference",
                )}
              />
              <Button
                variant="ghost"
                onClick={() => {
                  cancel();
                  setBusy(false);
                  reportError("");
                  onChange({});
                }}
              >
                Hapus foto latar
              </Button>
            </>
          )}
        </div>
      )}
    </FieldGroup>
  );

  if (!hasPromptTab) return photoContent;

  return (
    <Tabs
      value={tab}
      onValueChange={(next) => {
        if (next === "photo" || next === "prompt") setTab(next);
      }}
    >
      <TabsList className="w-full">
        <TabsTrigger value="photo">Dengan foto</TabsTrigger>
        <TabsTrigger value="prompt">Hanya prompt</TabsTrigger>
      </TabsList>
      <TabsContent value="photo" className="pt-2">
        {photoContent}
      </TabsContent>
      <TabsContent value="prompt" className="pt-2">
        <FieldGroup>
          {promptItems.length > 7 &&
            renderSearch(
              promptSearchId,
              promptSearch,
              setPromptSearch,
              "Cari latar prompt",
            )}
          <RadioGroup
            aria-label="Latar hanya prompt"
            value={selectedPromptValue}
            onValueChange={(raw) => {
              const next = String(raw);
              cancel();
              setBusy(false);
              reportError("");
              if (next.startsWith("setting:")) {
                onChange(undefined);
                onSettingPresetChange?.(next.slice("setting:".length));
              }
            }}
          >
            <FieldSet className="gap-3">
              {filteredPrompts.map(renderItem)}
            </FieldSet>
          </RadioGroup>
          {!filteredPrompts.length && (
            <Empty role="status">
              <EmptyHeader>
                <EmptyTitle>Latar tidak ditemukan</EmptyTitle>
              </EmptyHeader>
              <EmptyContent>
                <Button variant="outline" onClick={() => setPromptSearch("")}>
                  Tampilkan semua
                </Button>
              </EmptyContent>
            </Empty>
          )}
        </FieldGroup>
      </TabsContent>
    </Tabs>
  );
}
