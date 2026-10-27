import {
  SparkChoice,
  SparkOptions,
  SparkPanel,
  SparkTextField,
} from "@evetry/ui/mobile";
import { Frame, MapPin, PersonStanding, Sun } from "lucide-react";
import type { PromptMagicSettings } from "../types";
import { SHOT_OPTIONS } from "./shot-options";

export { SHOT_OPTIONS } from "./shot-options";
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

export const POSE_OPTIONS = [
  {
    label: "Berdiri Santai Menghadap Kamera",
    value:
      "relaxed full-body editorial pose, standing upright with natural weight shift and hands lightly poised",
  },
  {
    label: "Gerakan Melangkah Santai (Candid Walk)",
    value:
      "candid walking motion looking slightly away from camera, dynamic fabric movement",
  },
  {
    label: "Sudut 3/4 Profil Pakaian",
    value:
      "editorial three-quarter angle showcasing garment profile, one hand gently in pocket",
  },
  {
    label: "Bersandar Santai pada Tiang / Dinding",
    value:
      "casual relaxed posture leaning gently against an architectural column, effortlessly stylish",
  },
];

export const LIGHTING_OPTIONS = [
  {
    label: "Cahaya Studio Rata & Terang (Katalog)",
    value:
      "soft diffused cinematic studio lighting, flattering even light on clothing textiles",
  },
  {
    label: "Sinar Matahari Hangat (Golden Hour)",
    value:
      "natural warm golden hour sunlight streaming in at an angle, authentic sun-kissed highlights",
  },
  {
    label: "Cahaya Kontras Editorial (Dramatis)",
    value:
      "high-fashion directional editorial lighting with soft gentle shadow falloff",
  },
  {
    label: "Cahaya Alami Jendela (Airy)",
    value:
      "bright airy Scandinavian overcast daylight, clean true-to-life color rendering",
  },
];

const ASPECT_RATIOS = [
  { label: "3:4 · Lookbook", value: "3:4" },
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
        <SparkOptions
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
      <SparkPanel title="Arah visual">
        <div className="spark-row-group">
          <SparkChoice
            label="Komposisi"
            value={settings.shotType}
            options={SHOT_OPTIONS}
            onChange={(value) => update("shotType", value)}
            icon={<Frame />}
            description="Pilih area model dan outfit yang terlihat dalam foto."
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
      </SparkPanel>
      <SparkPanel title="Sentuhan akhir">
        <SparkTextField
          label="Catatan styling"
          multiline
          value={settings.customNote}
          maxLength={1500}
          onChange={(value) => update("customNote", value)}
          placeholder="Contoh: tas di bahu kiri, latar sederhana…"
        />
      </SparkPanel>
    </div>
  );
}
