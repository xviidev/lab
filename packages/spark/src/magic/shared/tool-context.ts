import type { SparkProductCategory, ProductPhotoView } from "@evetry/core/product-presentation";
import type { ProductReferenceImage } from "../engine/canvas-hd-exporter";

export interface ProductToolContext {
  sparkCategory?: SparkProductCategory;
  productId?: string;
  sourceName?: string;
  productName: string;
  description: string;
  attributeJson: string;
  references: Array<ProductReferenceImage & { view?: ProductPhotoView }>;
}
export interface ProductToolResult {
  modelSource?: "reference" | "external";
  prompt: string;
  sheet: string;
  attributeJson?: string;
  references?: ProductReferenceImage[];
  modelReference?: { src: string; label: string };
}
