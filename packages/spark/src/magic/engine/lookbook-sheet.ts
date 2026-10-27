import type { CompositeExportOptions } from "./canvas-hd-exporter";
import { renderCompositeCanvas } from "./canvas-hd-exporter";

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

/** Keep the original model exporter intact; Tanpa model receives product panels only. */
export async function renderLookbookCanvas(
  options: CompositeExportOptions,
): Promise<HTMLCanvasElement> {
  if (options.model.sourceType !== "external")
    return renderCompositeCanvas(options);
  const slots = options.slots.filter((slot) => slot.product);
  if (!slots.length || slots.length > 12)
    throw new Error("Pilih 1–12 produk untuk lembar referensi.");
  const results = await Promise.allSettled(
    slots.map((slot) => loadProductImage(slot.product!.imageUrl)),
  );
  const failed = results.flatMap((result, index) =>
    result.status === "rejected" ? [slots[index].product!.title] : [],
  );
  if (failed.length) throw new Error("Foto gagal dimuat: " + failed.join(", "));
  const images = results.map((result) => {
    if (result.status !== "fulfilled")
      throw new Error("Referensi tidak lengkap.");
    return result.value;
  });
  const width = options.width ?? 2400;
  const columns = Math.min(3, slots.length);
  const margin = 48,
    gap = 32,
    header = 180;
  const panelWidth = (2400 - margin * 2 - gap * (columns - 1)) / columns;
  const rowHeights: number[] = [];
  for (let index = 0; index < images.length; index += columns) {
    const ratio = Math.max(
      ...images
        .slice(index, index + columns)
        .map((image) => image.naturalHeight / image.naturalWidth),
    );
    rowHeights.push(
      132 + (panelWidth - 32) * Math.min(1.5, Math.max(0.85, ratio)),
    );
  }
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = Math.max(
    options.height ?? 0,
    Math.ceil(
      ((header +
        margin +
        rowHeights.reduce((sum, height) => sum + height, 0) +
        gap * (rowHeights.length - 1)) *
        width) /
        2400,
    ),
  );
  const context = canvas.getContext("2d");
  if (!context)
    throw new Error("Perangkat ini tidak dapat membuat lembar referensi.");
  context.scale(width / 2400, width / 2400);
  context.fillStyle = "#F5F5F4";
  context.fillRect(0, 0, 2400, (canvas.height * 2400) / width);
  context.fillStyle = "#1C1917";
  context.font = "bold 34px sans-serif";
  context.fillText("EVETRY LOOKBOOK REFERENCE", margin, 72);
  context.font = "22px sans-serif";
  context.fillText(
    "# = SELECTED PRODUCT / MODEL PROVIDED IN DESTINATION APP",
    margin,
    113,
    2400 - margin * 2,
  );
  let y = header;
  rowHeights.forEach((height, row) => {
    const count = Math.min(columns, slots.length - row * columns);
    const start = (2400 - count * panelWidth - (count - 1) * gap) / 2;
    for (let column = 0; column < count; column++) {
      const index = row * columns + column,
        slot = slots[index],
        image = images[index],
        x = start + column * (panelWidth + gap);
      context.fillStyle = "#FFFFFF";
      context.fillRect(x, y, panelWidth, height);
      context.fillStyle = "#1C1917";
      context.font = "bold 25px sans-serif";
      context.fillText(
        `#${index + 1} · ${slot.slotLabel}`,
        x + 20,
        y + 38,
        panelWidth - 40,
      );
      context.font = "21px sans-serif";
      context.fillText(slot.product!.title, x + 20, y + 76, panelWidth - 40);
      const imageWidth = panelWidth - 32,
        imageHeight = height - 132;
      const scale = Math.min(
        imageWidth / image.naturalWidth,
        imageHeight / image.naturalHeight,
      );
      const w = image.naturalWidth * scale,
        h = image.naturalHeight * scale;
      context.drawImage(
        image,
        x + 16 + (imageWidth - w) / 2,
        y + 116 + (imageHeight - h) / 2,
        w,
        h,
      );
    }
    y += height + gap;
  });
  canvas.toDataURL("image/png");
  return canvas;
}
