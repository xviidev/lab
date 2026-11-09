import {
  SparkChoice,
  SparkOptions,
  SparkPanel,
  SparkSettingsSection,
  SparkTextField,
} from "@evetry/ui/mobile";
import { Frame, MapPin, PersonStanding, Sun } from "lucide-react";
import type { PromptMagicSettings } from "../types";
import {
  COMPOSITION_OPTIONS,
  POSE_OPTIONS,
  LIGHTING_OPTIONS,
} from "../visual-options";

export { SETTINGS_OPTIONS };

interface SettingsPanelProps {
  settings: PromptMagicSettings;
  onChange: (settings: PromptMagicSettings) => void;
}

export const ENGINE_LABELS = {
  universal: "Universal",
  flow: "Google Flow",
  midjourney: "Midjourney",
  flux: "Flux",
  stablediffusion: "Stable Diffusion",
};

import { SETTINGS_OPTIONS } from "@evetry/core/video-settings";

const ASPECT_RATIOS = [
  { label: "3:4 · Vertikal", value: "3:4" },
  { label: "4:5 · Portrait", value: "4:5" },
  { label: "1:1 · Kotak", value: "1:1" },
  { label: "9:16 · Vertikal", value: "9:16" },
  { label: "16:9 · Horizontal", value: "16:9" },
];
export function optionLabel(
  options: { label: string; value: string }[],
  value: string,
) {
  return options.find((option) => option.value === value)?.label ?? value;
}

export function SettingsPanel({ settings, onChange }: SettingsPanelProps) {
  const update = (key: keyof PromptMagicSettings, value: string) =>
    onChange({ ...settings, [key]: value });
  return (
    <div className="spark-editor-stack">
      <SparkPanel title="Format hasil">
        <SparkChoice
          label="Aplikasi AI"
          value={settings.engine}
          options={Object.entries(ENGINE_LABELS).map(([value, label]) => ({
            value,
            label,
          }))}
          onChange={(value) => update("engine", value)}
        />
        <SparkOptions
          label="Rasio foto"
          appearance="ratios"
          value={settings.aspectRatio}
          options={ASPECT_RATIOS.map((option) => ({
            ...option,
            label: option.value,
          }))}
          onChange={(value) => update("aspectRatio", value)}
        />
      </SparkPanel>
      <SparkPanel title="Pengaturan visual" rows>
        <SparkSettingsSection
          title="Arah visual"
          summary={[
            optionLabel(COMPOSITION_OPTIONS, settings.shotType),
            optionLabel(SETTINGS_OPTIONS, settings.setting),
          ]
            .filter(Boolean)
            .join(" · ")}
        >
          <div className="spark-row-group">
            <SparkChoice
              label="Komposisi"
              value={settings.shotType}
              options={COMPOSITION_OPTIONS}
              onChange={(value) => update("shotType", value)}
              icon={<Frame />}
              description="Pilih area tubuh atau produk yang terlihat dalam foto."
            />
            <SparkChoice
              label="Latar & lokasi"
              value={settings.setting}
              options={SETTINGS_OPTIONS}
              onChange={(value) => update("setting", value)}
              icon={<MapPin />}
            />
            <SparkChoice
              label="Pose model"
              value={settings.pose}
              options={POSE_OPTIONS}
              onChange={(value) => update("pose", value)}
              icon={<PersonStanding />}
            />
            <SparkChoice
              label="Pencahayaan"
              value={settings.lighting}
              options={LIGHTING_OPTIONS}
              onChange={(value) => update("lighting", value)}
              icon={<Sun />}
            />
          </div>
        </SparkSettingsSection>
        <SparkSettingsSection
          title="Catatan styling"
          summary={settings.customNote || "Tidak ada catatan"}
        >
          <SparkTextField
            label="Catatan styling"
            aiKind="notes"
            multiline
            value={settings.customNote}
            maxLength={1500}
            onChange={(value) => update("customNote", value)}
            placeholder="Contoh: tas di bahu kiri, latar sederhana…"
          />
        </SparkSettingsSection>
      </SparkPanel>
    </div>
  );
}
