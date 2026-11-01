import type {
  ProductPresentation,
  SparkProductCategory,
  ProductPhotoView,
} from "@evetry/core/product-presentation";

export type FashionSlotType =
  | "top"
  | "bottom"
  | "shoes"
  | "outerwear"
  | "accessory"
  | "dress"
  | "hijab"
  | "custom"
  | `custom_${string}`;

export interface FashionSlotConfig {
  id: FashionSlotType;
  label: string;
  categoryHints: string[]; // matched against category slug or name
  placeholder: string;
  defaultIcon: string;
}

export interface SelectedProductItem {
  sparkCategory?: SparkProductCategory;
  id: string;
  title: string;
  brand?: string | null;
  price?: number | null;
  imageUrl: string;
  categoryName?: string | null;
  categorySlug?: string | null;
  description?: string | null;
  attributeJson?: string;
  photos?: Array<{
    id: string;
    src: string;
    label: string;
    view?: ProductPhotoView;
  }>;
}

export interface ModelPersona {
  characterId?: "eva" | "tori";
  portraitUrl?: string;
  imageUrl: string | null;
  sourceType: "local" | "preset" | "external";
  name: string;
  gender: "female" | "male" | "unisex";
  ethnicity: string;
  styleVibe: string;
}

export type TargetAiEngine =
  "midjourney" | "flux" | "stablediffusion" | "universal" | "flow";

export interface PromptMagicSettings {
  engine: TargetAiEngine;
  setting: string;
  pose: string;
  lighting: string;
  shotType: string;
  aspectRatio: "3:4" | "4:5" | "1:1" | "9:16" | "16:9";
  customNote: string;
  modelPersona: ModelPersona;
}

export interface SlotState {
  presentation?: ProductPresentation;
  slotId: FashionSlotType;
  slotLabel: string;
  product: SelectedProductItem | null;
  visualDetails?: string;
  stylingNote?: string;
  garmentJson?: string;
}
