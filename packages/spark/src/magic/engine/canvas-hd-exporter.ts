import type { ModelPersona, SlotState } from '../types'

export interface CompositeExportOptions {
  model: ModelPersona
  slots: SlotState[]
  width?: number
  height?: number
}

export interface ProductReferenceImage {
  id: string
  src: string
  label: string
}

export const MAX_PRODUCT_REFERENCES = 12

export async function exportProductReferenceSheet(
  references: ProductReferenceImage[],
): Promise<string> {
  if (!references.length || references.length > MAX_PRODUCT_REFERENCES)
    throw new Error('Gunakan 1–12 foto referensi.')
  const loaded = await Promise.allSettled(
    references.map((item) => loadImage(item.src)),
  )
  const failed = loaded.flatMap((result, index) =>
    result.status === 'rejected'
      ? [`#${index + 1} ${references[index].label}`]
      : [],
  )
  if (failed.length)
    throw new Error(
      `Foto gagal digabung: ${failed.join('; ')}. Hapus atau unggah ulang foto tersebut.`,
    )
  return renderReferenceSheet(
    references.map((reference, index) => ({
      tag: '#' + (index + 1) + (index === 0 ? ' · PRIMARY' : ' · SUPPORTING'),
      label: reference.label,
    })),
    loaded.map((result) => {
      if (result.status !== 'fulfilled')
        throw new Error('Referensi tidak lengkap.')
      return result.value
    }),
    'EVETRY PRODUCT REFERENCES',
    'ONE PRODUCT / #1 PRIMARY VIEW / OTHER PANELS = SUPPORTING VIEWS',
  ).toDataURL('image/png')
}

interface ReferencePanel {
  tag: string
  label: string
}

// All generators use the same measured rows; adding references never compresses earlier panels.
function renderReferenceSheet(
  panels: ReferencePanel[],
  images: HTMLImageElement[],
  title: string,
  subtitle: string,
  width = 2400,
  minimumHeight = 0,
): HTMLCanvasElement {
  const margin = 48
  const gap = 32
  const cols = panels.length <= 2 ? 2 : 3
  const panelWidth = (2400 - margin * 2 - gap * (cols - 1)) / cols
  const imageWidth = panelWidth - 32
  const headerHeight = 180
  const rowHeights: number[] = []
  for (let index = 0; index < images.length; index += cols) {
    const ratios = images
      .slice(index, index + cols)
      .map((image) => image.naturalHeight / image.naturalWidth)
    rowHeights.push(132 + imageWidth * Math.min(1.5, Math.max(0.85, ...ratios)))
  }
  const logicalHeight =
    headerHeight +
    rowHeights.reduce((sum, height) => sum + height, 0) +
    gap * (rowHeights.length - 1) +
    margin
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = Math.max(
    minimumHeight,
    Math.ceil((logicalHeight * width) / 2400),
  )
  const ctx = canvas.getContext('2d')
  if (!ctx)
    throw new Error('Perangkat ini tidak dapat membuat lembar referensi.')
  const scale = width / 2400
  ctx.scale(scale, scale)
  ctx.fillStyle = '#F5F5F4'
  ctx.fillRect(0, 0, 2400, canvas.height / scale)
  ctx.fillStyle = '#1C1917'
  ctx.font = 'bold 34px sans-serif'
  ctx.fillText(title, margin, 72)
  ctx.fillStyle = '#57534E'
  ctx.font = '22px sans-serif'
  ctx.fillText(subtitle, margin, 113, 2400 - margin * 2)
  let rowY = headerHeight
  rowHeights.forEach((rowHeight, row) => {
    const count = Math.min(cols, panels.length - row * cols)
    const rowWidth = count * panelWidth + (count - 1) * gap
    const rowX = (2400 - rowWidth) / 2
    for (let col = 0; col < count; col++) {
      const index = row * cols + col
      const x = rowX + col * (panelWidth + gap)
      ctx.fillStyle = '#FFFFFF'
      ctx.fillRect(x, rowY, panelWidth, rowHeight)
      ctx.strokeStyle = '#E7E5E4'
      ctx.lineWidth = 2
      ctx.strokeRect(x, rowY, panelWidth, rowHeight)
      ctx.fillStyle = '#1C1917'
      ctx.font = 'bold 25px sans-serif'
      ctx.fillText(panels[index].tag, x + 20, rowY + 38, panelWidth - 40)
      ctx.fillStyle = '#57534E'
      ctx.font = '21px sans-serif'
      drawLabel(ctx, panels[index].label, x + 20, rowY + 72, panelWidth - 40)
      drawImageContain(
        ctx,
        images[index],
        x + 16,
        rowY + 116,
        imageWidth,
        rowHeight - 132,
      )
    }
    rowY += rowHeight + gap
  })
  canvas.toDataURL('image/png')
  return canvas
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const timer = window.setTimeout(() => {
      img.onload = null
      img.onerror = null
      reject(new Error('Waktu memuat gambar habis.'))
    }, 12000)
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      window.clearTimeout(timer)
      if (!img.naturalWidth || !img.naturalHeight)
        reject(new Error('Gambar tidak valid.'))
      else resolve(img)
    }
    img.onerror = () => {
      window.clearTimeout(timer)
      reject(
        new Error('Gambar tidak dapat dimuat atau tidak mengizinkan ekspor.'),
      )
    }
    img.src = src
  })
}

function drawImageContain(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const scale = Math.min(w / img.naturalWidth, h / img.naturalHeight)
  const dw = img.naturalWidth * scale
  const dh = img.naturalHeight * scale
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh)
}

function drawLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  width: number,
) {
  const words = text.split(/\s+/)
  let line = ''
  let lineIndex = 0
  for (const word of words) {
    const next = line ? `${line} ${word}` : word
    if (ctx.measureText(next).width <= width) {
      line = next
      continue
    }
    if (lineIndex === 0 && line) {
      ctx.fillText(line, x, y, width)
      lineIndex = 1
      line = word
    } else {
      let tail = next
      while (tail && ctx.measureText(`${tail}…`).width > width)
        tail = tail.slice(0, -1)
      ctx.fillText(`${tail}…`, x, y + lineIndex * 27)
      return
    }
  }
  ctx.fillText(line, x, y + lineIndex * 27, width)
}

export async function renderCompositeCanvas(
  options: CompositeExportOptions,
): Promise<HTMLCanvasElement> {
  const selected = options.slots.filter((slot) => slot.product)
  if (!options.model.imageUrl || selected.length === 0)
    throw new Error('Pilih model dan produk sebelum membuat lembar referensi.')
  if (selected.length > 12)
    throw new Error('Maksimal 12 produk dalam satu lembar referensi.')
  const sources = [
    { label: 'Model', src: options.model.imageUrl },
    ...selected.map((slot, index) => ({
      label: `#${index + 1} ${slot.slotLabel}: ${slot.product!.title}`,
      src: slot.product!.imageUrl,
    })),
  ]
  const loaded = await Promise.allSettled(
    sources.map((source) => loadImage(source.src)),
  )
  const failed = loaded.flatMap((result, index) =>
    result.status === 'rejected' ? [sources[index].label] : [],
  )
  if (failed.length)
    throw new Error(
      `Gambar referensi gagal dimuat: ${failed.join('; ')}. Periksa gambar produk atau unggah ulang foto model, lalu coba lagi.`,
    )
  const images = loaded.map((result) => {
    if (result.status !== 'fulfilled')
      throw new Error('Gambar referensi tidak lengkap.')
    return result.value
  })
  return renderReferenceSheet(
    [
      {
        tag: 'MODEL · IDENTITY',
        label: options.model.name || 'Model reference',
      },
      ...selected.map((slot, index) => ({
        tag: '#' + (index + 1) + ' · ' + slot.slotLabel.toUpperCase(),
        label: [slot.product!.brand, slot.product!.title]
          .filter(Boolean)
          .join(' · '),
      })),
    ],
    images,
    'EVETRY LOOKBOOK REFERENCE',
    'MODEL = IDENTITY REFERENCE / # = SELECTED PRODUCT',
    options.width,
    options.height,
  )
}

export async function exportCompositeDataUrl(
  options: CompositeExportOptions,
): Promise<string> {
  return (await renderCompositeCanvas(options)).toDataURL('image/png')
}

export function downloadReferenceImage(
  dataUrl: string,
  filename = 'evetry-lookbook-reference.png',
): void {
  const anchor = document.createElement('a')
  anchor.href = dataUrl
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
}

export async function downloadCompositeImage(
  options: CompositeExportOptions,
  filename = 'evetry-lookbook-reference.png',
): Promise<void> {
  downloadReferenceImage(await exportCompositeDataUrl(options), filename)
}

export async function copyCanvasImageToClipboard(
  canvas: HTMLCanvasElement,
): Promise<boolean> {
  try {
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/png'),
    )
    if (!blob || !('clipboard' in navigator) || !('ClipboardItem' in window))
      return false
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
    return true
  } catch {
    return false
  }
}

export async function copyCompositeImageToClipboard(
  options: CompositeExportOptions,
): Promise<boolean> {
  try {
    return await copyCanvasImageToClipboard(
      await renderCompositeCanvas(options),
    )
  } catch {
    return false
  }
}

export async function copyReferenceImageToClipboard(
  dataUrl: string,
): Promise<boolean> {
  try {
    const image = await loadImage(dataUrl)
    const canvas = document.createElement('canvas')
    canvas.width = image.naturalWidth
    canvas.height = image.naturalHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return false
    ctx.drawImage(image, 0, 0)
    return await copyCanvasImageToClipboard(canvas)
  } catch {
    return false
  }
}
