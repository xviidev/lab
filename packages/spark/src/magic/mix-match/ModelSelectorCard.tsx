import { readModelPhoto } from "@evetry/core/images/model-photo";
import { Alert } from "@evetry/ui/components/ui/alert";
import {
  SparkActionRow,
  SparkChoice,
  SparkOptions,
  SparkPanel,
  SparkSettingsSection,
  SparkTextField,
} from "@evetry/ui/mobile";
import { UploadCloudIcon, UserCheckIcon, ClipboardPaste } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  extractImageFilesFromClipboardEvent,
  readImageFilesFromClipboard,
} from "@evetry/ui/lib/clipboard";
import type { ModelPersona } from "../types";
import {
  MODEL_PRESETS as PRESET_MODELS,
  currentModel,
  modelCharacter,
} from "../model-presets";

interface ModelSelectorCardProps {
  model: ModelPersona;
  onChange: (model: ModelPersona) => void;
}

export function ModelSelectorCard({
  model: suppliedModel,
  onChange,
}: ModelSelectorCardProps) {
  const model = currentModel(suppliedModel);
  const character = modelCharacter(model);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [isReading, setIsReading] = useState(false);
  const uploadSequence = useRef(0);
  const activeTab =
    model.sourceType === "external"
      ? "external"
      : model.sourceType === "local"
        ? "upload"
        : "preset";
  const setActiveTab = (value: string) => {
    uploadSequence.current += 1;
    setIsReading(false);
    setUploadError("");
    if (value === "external")
      onChange({
        imageUrl: null,
        sourceType: "external",
        name: "Tanpa model",
        gender: "unisex",
        ethnicity: "",
        styleVibe: "",
      });
    else if (value === "preset")
      onChange({ ...PRESET_MODELS[0], sourceType: "preset" });
    else if (value === "upload")
      onChange({
        ...model,
        characterId: undefined,
        portraitUrl: undefined,
        sourceType: "local",
        imageUrl: model.sourceType === "local" ? model.imageUrl : null,
      });
  };

  useEffect(() => {
    return () => {
      uploadSequence.current += 1;
    };
  }, []);

  const handleFileChange = async (file: File) => {
    const sequence = ++uploadSequence.current;
    setUploadError("");
    setIsReading(true);
    try {
      const dataUrl = await readModelPhoto(file);
      if (sequence !== uploadSequence.current) return;
      const updated: ModelPersona = {
        ...model,
        characterId: undefined,
        portraitUrl: undefined,
        imageUrl: dataUrl,
        sourceType: "local",
        name: file.name.replace(/\.[^/.]+$/, "").slice(0, 24) || "Foto Saya",
      };
      onChange(updated);
    } catch (error) {
      if (sequence === uploadSequence.current)
        setUploadError(
          error instanceof Error ? error.message : "Foto tidak dapat diproses.",
        );
    } finally {
      if (sequence === uploadSequence.current) setIsReading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleClear = () => {
    uploadSequence.current += 1;
    setIsReading(false);
    setUploadError("");
    const updated: ModelPersona = {
      ...PRESET_MODELS[0],
      sourceType: "preset",
    };
    onChange(updated);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className="spark-editor-stack">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        hidden
        aria-label="Unggah foto model"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void handleFileChange(file);
        }}
      />
      {uploadError && <Alert>{uploadError}</Alert>}
      {isReading && (
        <p role="status" className="spark-help">
          Menyiapkan foto model…
        </p>
      )}
      <SparkPanel title="Model referensi">
        <SparkOptions
          label="Sumber model"
          value={activeTab}
          options={[
            { value: "preset", label: "Model pilihan" },
            { value: "upload", label: "Foto sendiri" },
            { value: "external", label: "Tanpa model" },
          ]}
          onChange={setActiveTab}
        />
        {activeTab === "preset" ? (
          <SparkOptions
            label="Pilih model"
            appearance="photos"
            value={model.imageUrl ?? ""}
            options={PRESET_MODELS.map((preset) => ({
              value: preset.imageUrl!,
              image: preset.portraitUrl ?? preset.imageUrl!,
              label: preset.name,
              description:
                modelCharacter(preset)?.id === "eva"
                  ? "23 tahun · 165 cm · 52 kg"
                  : "25 tahun · 178 cm · 68 kg",
            }))}
            onChange={(value) => {
              const preset = PRESET_MODELS.find(
                (item) => item.imageUrl === value,
              );
              if (preset) {
                uploadSequence.current += 1;
                setIsReading(false);
                setUploadError("");
                onChange({ ...preset, sourceType: "preset" });
              }
            }}
          />
        ) : activeTab === "upload" ? (
          <div
            className="spark-model-upload"
            tabIndex={0}
            data-dragging={isDragging || undefined}
            onDragOver={(event) => {
              event.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setIsDragging(false);
              const file = event.dataTransfer.files.item(0);
              if (file) void handleFileChange(file);
            }}
            onPaste={async (event) => {
              const files = await extractImageFilesFromClipboardEvent(
                event.nativeEvent,
              );
              if (files[0]) {
                event.preventDefault();
                void handleFileChange(files[0]);
              }
            }}
          >
            {model.sourceType === "local" && model.imageUrl && (
              <img
                className="spark-model-upload-preview"
                src={model.imageUrl}
                alt={model.name}
              />
            )}
            <SparkActionRow
              label={
                model.sourceType === "local"
                  ? "Ganti foto model"
                  : "Unggah foto model"
              }
              icon={<UploadCloudIcon />}
              description="JPG, PNG, WEBP · Maksimal 10 MB"
              onClick={() => fileInputRef.current?.click()}
              disabled={isReading}
            />
            <SparkActionRow
              label="Tempel foto model"
              icon={<ClipboardPaste />}
              description="Tempel gambar dari clipboard (Ctrl+V)"
              disabled={isReading}
              onClick={async () => {
                try {
                  const files = await readImageFilesFromClipboard();
                  if (files[0]) void handleFileChange(files[0]);
                } catch (err) {
                  setUploadError(
                    err instanceof Error
                      ? err.message
                      : "Gagal membaca clipboard.",
                  );
                }
              }}
            />
            {model.sourceType === "local" && (
              <SparkActionRow
                label="Gunakan model bawaan"
                onClick={handleClear}
                icon={<UserCheckIcon />}
              />
            )}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            Tidak menyertakan referensi atau identitas model.
          </p>
        )}
      </SparkPanel>
      {character && (
        <SparkPanel title="Profil model">
          <SparkSettingsSection
            title={`Profil ${character.name}`}
            summary={`${character.age} tahun · ${character.heightCm} cm · ${character.weightKg} kg`}
          >
            <img
              src={character.imageUrl}
              alt={`${character.name}: badan tampak depan, samping, dan belakang`}
              className="w-full object-contain"
            />
            <p className="text-sm">
              {character.age} tahun · {character.heightCm} cm ·{" "}
              {character.weightKg} kg
            </p>
            <p className="text-sm text-muted-foreground">
              Potret wajah dan badan: depan, samping, belakang.
            </p>
            <p className="text-sm text-muted-foreground">
              {character.characteristics}
            </p>
          </SparkSettingsSection>
        </SparkPanel>
      )}
      {activeTab === "upload" && (
        <SparkPanel title="Identitas model">
          <SparkOptions
            label="Gender"
            value={model.gender}
            options={[
              { value: "female", label: "Perempuan" },
              { value: "male", label: "Laki-laki" },
              { value: "unisex", label: "Netral" },
            ]}
            onChange={(value) =>
              onChange({ ...model, gender: value as ModelPersona["gender"] })
            }
          />
          <SparkChoice
            label="Tipe / Etnis"
            value={model.ethnicity}
            options={[
              {
                value: "Indonesian / Southeast Asian",
                label: "Indonesia / Asia Tenggara",
              },
              { value: "East Asian", label: "Asia Timur" },
              { value: "Global International", label: "Internasional" },
            ]}
            onChange={(value) => onChange({ ...model, ethnicity: value })}
            icon={<UserCheckIcon />}
          />
          <SparkTextField
            label="Nama panggilan"
            value={model.name}
            onChange={(value) => onChange({ ...model, name: value })}
            placeholder="Nama model…"
          />
        </SparkPanel>
      )}
    </div>
  );
}
