import type { ModelPersona } from "../types";
import type { SlotState } from "../types";
import {
  slotReferencePhotos,
  MAX_DOCUMENT_PRODUCT_PHOTOS,
} from "../shared/product-reference-photos";
import {
  productDirectionType,
  PRODUCT_PHOTO_VIEWS,
  type ProductPhotoView,
} from "@evetry/core/product-presentation";
import type { ProductReferenceImage } from "./canvas-hd-exporter";
import type { CompositeExportOptions } from "./canvas-hd-exporter";
import {
  currentModel,
  modelDescriptionInfo,
  type ModelDescriptionInfo,
} from "../model-presets";

export const LOOKBOOK_LAYOUT_VERSION = 13;

export interface DocumentReference {
  src: string;
  label: string;
  tag?: string;
  fullWidth?: boolean;
  viewLabel?: string;
  view?: ProductPhotoView;
}
export interface ReferenceDocumentOptions {
  references: DocumentReference[];
  model?: ModelPersona;
  width?: number;
  height?: number;
}

export async function renderReferenceDocument(
  options: ReferenceDocumentOptions,
): Promise<HTMLCanvasElement> {
  const references = options.references;
  if (
    !references.length ||
    references.filter((ref) => !ref.fullWidth).length >
      MAX_DOCUMENT_PRODUCT_PHOTOS ||
    references.filter((ref) => ref.fullWidth).length > 1
  )
    throw new Error(
      "Lembar referensi maksimal 24 foto produk dan satu foto adegan.",
    );
  const model = options.model && currentModel(options.model);
  const hasModel = model && model.sourceType !== "external";
  const identityRows = hasModel ? 1 : 0;
  if (hasModel && !model.imageUrl)
    throw new Error("Pilih foto model sebelum membuat referensi.");
  const margin = 64;
  const columns = 2,
    gap = 74,
    rowGap = 94,
    modelPanelHeight = 1148,
    pageWidth = 2806;
  const contentWidth = pageWidth - margin * 2;
  const productWidth = (contentWidth - gap * (columns - 1)) / columns;
  const portraitWidth = (contentWidth - gap * 2) / 3;
  const rightColWidth = contentWidth - portraitWidth - gap;
  const innerGap = 28;
  const bodyHeight = 784;
  const descHeight = modelPanelHeight - bodyHeight - innerGap;
  // Rasio foto produk standar 4:5 (lebar : tinggi = 4 : 5)
  // imageWidth = productWidth - 56
  // imageHeight = (imageWidth * 5) / 4 = 1.25 * imageWidth
  // productPanelHeight = imageHeight + 140 (112 top offset + 28 bottom padding)
  const productImageWidth = productWidth - 56;
  const productImageHeight = Math.round((productImageWidth * 5) / 4);
  const productPanelHeight = productImageHeight + 140;

  let modelDescPanel: {
    x: number;
    y: number;
    width: number;
    height: number;
    info: ModelDescriptionInfo;
  } | null = null;

  interface ImagePanel {
    source: string;
    tag: string;
    label: string;
    x: number;
    y: number;
    width: number;
    height: number;
  }

  const modelImagePanels: ImagePanel[] = !hasModel
    ? []
    : model.portraitUrl
      ? [
          {
            source: model.portraitUrl,
            tag: "MODEL · PORTRAIT",
            label: model.name,
            x: margin,
            y: margin,
            width: portraitWidth,
            height: modelPanelHeight,
          },
          {
            source: model.imageUrl!,
            tag: "MODEL · BODY",
            label: "FRONT / SIDE / BACK",
            x: margin + portraitWidth + gap,
            y: margin,
            width: rightColWidth,
            height: bodyHeight,
          },
        ]
      : [
          {
            source: model.imageUrl!,
            tag: "MODEL · IDENTITY",
            label: model.name,
            x: margin,
            y: margin,
            width: portraitWidth,
            height: modelPanelHeight,
          },
          {
            source: model.imageUrl!,
            tag: "MODEL · BODY",
            label: model.name,
            x: margin + portraitWidth + gap,
            y: margin,
            width: rightColWidth,
            height: bodyHeight,
          },
        ];

  if (hasModel) {
    modelDescPanel = {
      x: margin + portraitWidth + gap,
      y: margin + bodyHeight + innerGap,
      width: rightColWidth,
      height: descHeight,
      info: modelDescriptionInfo(model),
    };
  }

  // Kelompokkan referensi produk standar (2 kolom) dan referensi lebar penuh (1 kolom full width)
  const standardRefs = references.filter((r) => !r.fullWidth);
  const fullWidthRefs = references.filter((r) => r.fullWidth);

  const startYProducts =
    margin + (identityRows ? modelPanelHeight + rowGap : 0);
  const standardPanels: ImagePanel[] = standardRefs.map((reference, index) => ({
    source: reference.src,
    tag: reference.tag ?? `#${index + 1} · REFERENCE`,
    label:
      reference.viewLabel ??
      (reference.view
        ? PRODUCT_PHOTO_VIEWS.find((view) => view.value === reference.view)
            ?.caption
        : undefined) ??
      (/belakang|back/i.test(reference.label)
        ? "BACK VIEW"
        : /samping|side/i.test(reference.label)
          ? "SIDE VIEW"
          : /depan|front/i.test(reference.label)
            ? "FRONT VIEW"
            : /detail/i.test(reference.label)
              ? "DETAIL VIEW"
              : "PRODUCT REFERENCE"),
    x: margin + (index % columns) * (productWidth + gap),
    y:
      startYProducts +
      Math.floor(index / columns) * (productPanelHeight + rowGap),
    width: productWidth,
    height: productPanelHeight,
  }));

  const standardRows = Math.ceil(standardRefs.length / columns);
  const startYFullWidth =
    startYProducts + standardRows * (productPanelHeight + rowGap);

  // Panel full-width (lebar maksimal seukuran contentWidth)
  const fullWidthImages = await Promise.all(
    fullWidthRefs.map(async (reference) => {
      try {
        return await loadProductImage(reference.src);
      } catch {
        throw new Error("Foto referensi gagal dimuat: " + reference.tag);
      }
    }),
  );
  let currentFullY = startYFullWidth;
  const fullWidthPanels: ImagePanel[] = fullWidthRefs.map(
    (reference, index) => {
      const image = fullWidthImages[index];
      const fullWidthPanelHeight =
        Math.round(
          ((contentWidth - 56) * image.naturalHeight) / image.naturalWidth,
        ) + 140;
      const panel: ImagePanel = {
        source: reference.src,
        tag: reference.tag ?? "FRAME REFERENCE · PRIMARY ANCHOR",
        label: reference.label,
        x: margin,
        y: currentFullY,
        width: contentWidth,
        height: fullWidthPanelHeight,
      };
      currentFullY += fullWidthPanelHeight + rowGap;
      return panel;
    },
  );

  const imagePanels: ImagePanel[] = [
    ...modelImagePanels,
    ...standardPanels,
    ...fullWidthPanels,
  ];

  const loaded = await Promise.allSettled(
    imagePanels.map((panel, index) =>
      index >= modelImagePanels.length + standardPanels.length
        ? Promise.resolve(
            fullWidthImages[
              index - modelImagePanels.length - standardPanels.length
            ],
          )
        : loadProductImage(panel.source),
    ),
  );
  const failed = loaded.flatMap((result, index) =>
    result.status === "rejected" ? [imagePanels[index].tag] : [],
  );
  if (failed.length)
    throw new Error("Foto referensi gagal dimuat: " + failed.join(", "));
  const width = options.width ?? pageWidth;
  const scale = width / pageWidth;
  const logicalHeight =
    (fullWidthPanels.length > 0
      ? currentFullY - rowGap
      : standardRows > 0
        ? startYFullWidth - rowGap
        : startYProducts) + margin;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = Math.max(
    options.height ?? 0,
    Math.ceil(logicalHeight * scale),
  );
  const context = canvas.getContext("2d");
  if (!context)
    throw new Error("Perangkat ini tidak dapat membuat lembar referensi.");
  context.scale(scale, scale);
  context.fillStyle = "#FFFFFF";
  context.fillRect(0, 0, pageWidth, canvas.height / scale);

  imagePanels.forEach((panel, index) => {
    const result = loaded[index];
    if (result.status !== "fulfilled")
      throw new Error("Referensi tidak lengkap.");
    const image = result.value;
    context.strokeStyle = "#D6D3D1";
    context.lineWidth = 2;
    context.strokeRect(
      panel.x + 1,
      panel.y + 1,
      panel.width - 2,
      panel.height - 2,
    );
    context.fillStyle = "#1C1917";
    context.font = "bold 30px sans-serif";
    context.fillText(panel.tag, panel.x + 28, panel.y + 44, panel.width - 56);
    context.font = "24px sans-serif";
    context.fillText(panel.label, panel.x + 28, panel.y + 84, panel.width - 56);
    const imageWidth = panel.width - 56,
      imageHeight = panel.height - 140;
    // Fit image inside available area preserving aspect ratio, centered
    const factor = Math.min(
      imageWidth / image.naturalWidth,
      imageHeight / image.naturalHeight,
    );
    const w = Math.round(image.naturalWidth * factor);
    const h = Math.round(image.naturalHeight * factor);
    const drawX = panel.x + 28 + Math.round((imageWidth - w) / 2);
    const drawY = panel.y + 112 + Math.round((imageHeight - h) / 2);
    context.drawImage(image, drawX, drawY, w, h);
  });

  if (modelDescPanel) {
    drawModelDescriptionPanel(context, modelDescPanel.info, modelDescPanel);
  }

  canvas.toDataURL("image/png");
  return canvas;
}

function drawModelDescriptionPanel(
  context: CanvasRenderingContext2D,
  info: ModelDescriptionInfo,
  panel: { x: number; y: number; width: number; height: number },
) {
  context.strokeStyle = "#D6D3D1";
  context.lineWidth = 2;
  context.strokeRect(
    panel.x + 1,
    panel.y + 1,
    panel.width - 2,
    panel.height - 2,
  );
  const padX = 28;
  const startX = panel.x + padX;
  const maxWidth = panel.width - padX * 2;

  // Header tag
  context.fillStyle = "#1C1917";
  context.font = "bold 28px sans-serif";
  context.fillText(info.tag, startX, panel.y + 44);

  // Meta badge
  const tagWidth = context.measureText(info.tag).width;
  context.fillStyle = "#57534E";
  context.font = "20px sans-serif";
  context.fillText(
    info.meta,
    startX + tagWidth + 24,
    panel.y + 44,
    maxWidth - tagWidth - 24,
  );

  // Separator
  if (typeof context.beginPath === "function") {
    context.strokeStyle = "#E7E5E4";
    context.lineWidth = 1.5;
    context.beginPath();
    context.moveTo(startX, panel.y + 64);
    context.lineTo(startX + maxWidth, panel.y + 64);
    context.stroke();
  }

  // Sections
  let currentY = panel.y + 96;
  const lineHeight = 26;
  const maxY = panel.y + panel.height - 18;

  for (const section of info.sections) {
    if (currentY > maxY - lineHeight) break;
    currentY = drawSectionText(
      context,
      section.label,
      section.text,
      startX,
      currentY,
      maxWidth,
      lineHeight,
      maxY,
    );
    currentY += 8;
  }
}

function drawSectionText(
  context: CanvasRenderingContext2D,
  label: string,
  text: string,
  x: number,
  startY: number,
  maxWidth: number,
  lineHeight: number,
  maxY: number,
): number {
  context.font = "bold 19px sans-serif";
  const labelText = label + " ";
  const labelWidth = context.measureText(labelText).width;

  context.font = "19px sans-serif";
  const words = text.split(" ");
  let line = "";
  let currentY = startY;
  let isFirstLine = true;

  for (let i = 0; i < words.length; i++) {
    if (currentY > maxY) break;
    const testLine = line + (line ? " " : "") + words[i];
    const availableWidth = isFirstLine ? maxWidth - labelWidth : maxWidth;
    const testWidth = context.measureText(testLine).width;

    if (testWidth > availableWidth && line) {
      if (isFirstLine) {
        context.fillStyle = "#0F172A";
        context.font = "bold 19px sans-serif";
        context.fillText(labelText, x, currentY);

        context.fillStyle = "#334155";
        context.font = "19px sans-serif";
        context.fillText(line, x + labelWidth, currentY);
        isFirstLine = false;
      } else {
        context.fillStyle = "#334155";
        context.font = "19px sans-serif";
        context.fillText(line, x, currentY);
      }
      line = words[i];
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }

  if (line && currentY <= maxY) {
    if (isFirstLine) {
      context.fillStyle = "#0F172A";
      context.font = "bold 19px sans-serif";
      context.fillText(labelText, x, currentY);

      context.fillStyle = "#334155";
      context.font = "19px sans-serif";
      context.fillText(line, x + labelWidth, currentY);
    } else {
      context.fillStyle = "#334155";
      context.font = "19px sans-serif";
      context.fillText(line, x, currentY);
    }
    currentY += lineHeight;
  }

  return currentY;
}

function loadProductImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const timer = window.setTimeout(() => {
      image.onload = null;
      image.onerror = null;
      reject(new Error("Waktu memuat foto produk habis."));
    }, 12000);
    image.crossOrigin = "anonymous";
    image.onload = () => {
      window.clearTimeout(timer);
      image.naturalWidth && image.naturalHeight
        ? resolve(image)
        : reject(new Error("Foto produk tidak valid."));
    };
    image.onerror = () => {
      window.clearTimeout(timer);
      reject(new Error("Foto produk tidak dapat dimuat."));
    };
    image.src = src;
  });
}

/** All workflows share page margins, panel padding and a two-column product grid. */
export async function renderLookbookCanvas(
  options: CompositeExportOptions,
): Promise<HTMLCanvasElement> {
  return renderReferenceDocument({
    ...options,
    references: lookbookDocumentReferences(options.slots),
  });
}

export function lookbookDocumentReferences(
  slots: SlotState[],
): DocumentReference[] {
  return slots
    .filter((slot) => slot.product)
    .flatMap((slot, index) =>
      slotReferencePhotos(slot).map((photo) => ({
        src: photo.src,
        viewLabel: photo.viewLabel,
        tag: `#${index + 1} · ${productDirectionType({
          id: slot.product!.id,
          sparkCategory: slot.product!.sparkCategory,
          name: slot.product!.title,
          categoryName: slot.product!.categoryName,
          categorySlug: slot.product!.categorySlug,
        })
          .replaceAll("_", " ")
          .toUpperCase()}${slot.presentation?.referencePhotos?.length ? ` · ${photo.viewLabel}` : ""}`,
        label: [slot.product!.brand, slot.product!.title]
          .filter(Boolean)
          .join(" · "),
      })),
    );
}
export async function exportProductReferenceDocument(
  references: ProductReferenceImage[],
): Promise<string> {
  return (await renderReferenceDocument({ references })).toDataURL("image/png");
}
