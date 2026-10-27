import type { SceneNode, SceneSpan } from './scene'
import type { FontDescriptor, MeasureTextFn } from './template-context'

type RichTextPart = { text: string; highlighted: boolean }

export interface RichTextOptions {
  text: string
  x: number
  y: number
  width: number
  height: number
  fontSize: number
  fontFamily: string
  fontWeight?: string
  lineHeight?: number
  fill: string
  highlightFill: string
  highlightFamily?: string
  highlightScale?: number
  align?: 'left' | 'center' | 'right'
  measure: MeasureTextFn
}

/**
 * Lays out text containing *highlighted* segments into pre-positioned SceneSpans.
 * Handles word-wrap and line-count truncation with ellipsis.
 * Uses the injected measure function — no DOM access.
 */
export function richText(options: RichTextOptions): SceneNode {
  const {
    text, x, y, width, height,
    fontSize, fontFamily, fontWeight = '600',
    lineHeight = 1.05,
    fill, highlightFill,
    highlightFamily = 'Mrs Saint Delafield',
    highlightScale = 1.5,
    align = 'left',
    measure,
  } = options

  const lineHeightPx = fontSize * lineHeight
  const maxLines = Math.max(1, Math.floor(height / lineHeightPx))

  // Parse *highlighted* segments
  const parts: RichTextPart[] = []
  let cursor = 0
  for (const match of text.matchAll(/(?<!\*)\*([^*]+)\*(?!\*)/g)) {
    const start = match.index
    if (start > cursor) parts.push({ text: text.slice(cursor, start), highlighted: false })
    parts.push({ text: match[1], highlighted: true })
    cursor = start + match[0].length
  }
  if (cursor < text.length) parts.push({ text: text.slice(cursor), highlighted: false })
  if (parts.length === 0) parts.push({ text, highlighted: false })

  // Word-wrap into lines
  const lines: RichTextPart[][] = [[]]
  let lineWidth = 0
  let truncated = false

  outer: for (const part of parts) {
    const size   = part.highlighted ? fontSize * highlightScale : fontSize
    const family = part.highlighted ? highlightFamily : fontFamily
    const weight = part.highlighted ? '400' : fontWeight
    const font: FontDescriptor = { family, size, weight }

    for (const chunk of part.text.split(/(\s+)/).filter(Boolean)) {
      const chunkWidth  = measure(chunk, font)
      const isSpace     = /^\s+$/.test(chunk)

      if (!isSpace && lineWidth > 0 && lineWidth + chunkWidth > width) {
        if (lines.length >= maxLines) { truncated = true; break outer }
        lines.push([])
        lineWidth = 0
      }
      if (isSpace && lineWidth === 0) continue

      const line     = lines[lines.length - 1]
      const previous = line.at(-1)
      if (previous?.highlighted === part.highlighted) {
        previous.text += chunk
      } else {
        line.push({ text: chunk, highlighted: part.highlighted })
      }
      lineWidth += chunkWidth
    }
  }

  if (truncated) {
    const last = lines.at(-1)?.at(-1)
    if (last) last.text = `${last.text.trimEnd()}…`
  }

  // Build pre-positioned spans
  const spans: SceneSpan[] = []
  for (const [lineIndex, line] of lines.entries()) {
    const renderedLineWidth = line.reduce((total, part) => {
      const size = part.highlighted ? fontSize * highlightScale : fontSize
      const family = part.highlighted ? highlightFamily : fontFamily
      const weight = part.highlighted ? '400' : fontWeight
      return total + measure(part.text, { family, size, weight })
    }, 0)
    let left =
      align === 'center'
        ? x + (width - renderedLineWidth) / 2
        : align === 'right'
          ? x + width - renderedLineWidth
          : x
    for (const part of line) {
      const size   = part.highlighted ? fontSize * highlightScale : fontSize
      const family = part.highlighted ? highlightFamily : fontFamily
      const weight = part.highlighted ? '400' : fontWeight
      const font: FontDescriptor = { family, size, weight }
      const partWidth = measure(part.text, font)

      spans.push({
        text: part.text,
        x: left,
        y: y + lineIndex * lineHeightPx - (part.highlighted ? fontSize * 0.2 : 0),
        fontSize: size,
        fontFamily: family,
        fontWeight: weight,
        fill: part.highlighted ? highlightFill : fill,
      })
      left += partWidth
    }
  }

  return { type: 'RichText', spans }
}

/**
 * Counts how many lines `text` wraps to when rendered at `maxWidth`.
 * Result is capped at `limit` (default 2) to avoid unbounded iteration.
 */
export function wrapLineCount(
  text: string,
  maxWidth: number,
  font: FontDescriptor,
  measure: MeasureTextFn,
  limit = 2,
): number {
  let lines     = 1
  let lineWidth = 0
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const wordWidth = measure(`${word} `, font)
    if (lineWidth > 0 && lineWidth + wordWidth > maxWidth) {
      if (++lines >= limit) return limit
      lineWidth = measure(word, font)
    } else {
      lineWidth += wordWidth
    }
  }
  return lines
}

/**
 * Binary-steps from `start` down to `min` (step `step`) to find the largest
 * font size at which `text` fits within `maxWidth`.
 */
export function fitFontSize(
  text: string,
  maxWidth: number,
  font: Omit<FontDescriptor, 'size'>,
  { start, min = 32, step = 2 }: { start: number; min?: number; step?: number },
  measure: MeasureTextFn,
): number {
  let size = start
  while (size > min && measure(text, { ...font, size }) > maxWidth) size -= step
  return size
}
