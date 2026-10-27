import type { ProductReferenceImage } from "../engine/canvas-hd-exporter";

export interface ProductToolContext {
  productId?: string;
  sourceName?: string;
  productName: string;
  description: string;
  attributeJson: string;
  references: ProductReferenceImage[];
}
export interface ProductToolResult {
  modelSource?: "reference" | "external";
  prompt: string;
  sheet: string;
  attributeJson?: string;
  references?: ProductReferenceImage[];
  modelReference?: { src: string; label: string };
}
