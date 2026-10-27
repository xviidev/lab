import type { BannerPage } from "../studio-types";
import { renderPageToCanvas } from "./canvas-renderer";
import { buildPdfFromJpegPages } from "./pdf-builder";

export type ExportScale = 1 | 2 | 3;
export type ExportFormat = "png" | "pdf";

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function getSafePageLabel(page: BannerPage): string {
  const safe = page.label
    .toLocaleLowerCase("id-ID")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return safe || `halaman-${page.pageNumber}`;
}

/**
 * Export a single banner page as a high-resolution PNG blob.
 */
export async function exportPageToPngBlob(
  page: BannerPage,
  scale: ExportScale = 2,
): Promise<Blob> {
  const canvas = await renderPageToCanvas(page, { scale });
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Gagal menghasilkan blob gambar."));
      },
      "image/png",
      1,
    );
  });
}

/**
 * Export a single banner page as high-resolution PNG file download.
 */
export async function downloadPageAsPng(
  page: BannerPage,
  scale: ExportScale = 2,
): Promise<void> {
  const blob = await exportPageToPngBlob(page, scale);
  const scaleSuffix = scale > 1 ? `@${scale}x` : "";
  const filename = `evetry-${String(page.pageNumber).padStart(2, "0")}-${getSafePageLabel(page)}${scaleSuffix}.png`;
  downloadBlob(blob, filename);
}

/**
 * Export multiple banner pages as individual PNG downloads sequentially.
 */
export async function downloadAllPagesAsPng(
  pages: readonly BannerPage[],
  scale: ExportScale = 2,
  onProgress?: (current: number, total: number) => void,
): Promise<void> {
  for (let i = 0; i < pages.length; i++) {
    const page = pages[i];
    onProgress?.(i + 1, pages.length);
    await downloadPageAsPng(page, scale);
    if (i < pages.length - 1) {
      await new Promise((resolve) => window.setTimeout(resolve, 250));
    }
  }
}

/**
 * Export all banner pages merged into a single publication-ready PDF Lookbook.
 */
export async function exportPagesToPdfBlob(
  pages: readonly BannerPage[],
  scale: ExportScale = 2,
  onProgress?: (current: number, total: number) => void,
): Promise<Blob> {
  const pdfPages: Array<{
    width: number;
    height: number;
    jpegBytes: Uint8Array;
  }> = [];

  for (let i = 0; i < pages.length; i++) {
    const page = pages[i];
    onProgress?.(i + 1, pages.length);

    const canvas = await renderPageToCanvas(page, { scale });
    const jpegBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error("Gagal menghasilkan JPEG untuk PDF."));
        },
        "image/jpeg",
        0.94,
      );
    });

    const arrayBuffer = await jpegBlob.arrayBuffer();
    pdfPages.push({
      width: canvas.width,
      height: canvas.height,
      jpegBytes: new Uint8Array(arrayBuffer),
    });
  }

  const pdfBytes = buildPdfFromJpegPages(pdfPages);
  return new Blob([pdfBytes.buffer as ArrayBuffer], {
    type: "application/pdf",
  });
}

/**
 * Download all pages merged as a PDF Lookbook.
 */
export async function downloadPagesAsPdf(
  pages: readonly BannerPage[],
  scale: ExportScale = 2,
  documentTitle = "evetry-lookbook",
  onProgress?: (current: number, total: number) => void,
): Promise<void> {
  const blob = await exportPagesToPdfBlob(pages, scale, onProgress);
  downloadBlob(blob, `${documentTitle}.pdf`);
}
