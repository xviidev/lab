import type { SceneNode, SceneSpan } from './scene'
import type { MeasureTextFn } from './template-context'

export type TextFormat = 'highlight' | 'italic' | 'bold' | 'list'
type Run = { text: string; highlight: boolean; italic: boolean; bold: boolean }
const markers = [['==', 'highlight'], ['**', 'bold'], ['*', 'italic']] as const

export function parseFormattedText(text: string, formats: readonly TextFormat[]): Run[] {
  const parse = (value: string, style: Omit<Run, 'text'>): Run[] => {
    const runs: Run[] = []
    let plain = ''
    const flush = () => { if (plain) runs.push({ text: plain, ...style }); plain = '' }
    for (let i = 0; i < value.length;) {
      let matched = false
      for (const [marker, format] of markers) {
        // A disabled bold marker must not accidentally become two italic markers.
        if (marker === '*' && (value[i - 1] === '*' || value[i + 1] === '*')) continue
        if (!formats.includes(format) || !value.startsWith(marker, i)) continue
        const end = value.indexOf(marker, i + marker.length)
        if (end <= i + marker.length) continue
        flush()
        runs.push(...parse(value.slice(i + marker.length, end), { ...style, [format]: true }))
        i = end + marker.length
        matched = true
        break
      }
      if (!matched) plain += value[i++]
    }
    flush()
    return runs
  }
  return parse(text, { highlight: false, italic: false, bold: false })
}

export function formatSelection(text: string, start: number, end: number, format: TextFormat) {
  if (format === 'list') {
    start = text.lastIndexOf('\n', Math.max(0, start - 1)) + 1
    const next = text.indexOf('\n', end)
    end = next < 0 ? text.length : next
    const lines = text.slice(start, end).split('\n')
    const remove = lines.every(line => /^- /.test(line))
    const replacement = lines.map(line => remove ? line.slice(2) : `- ${line}`).join('\n')
    return { text: text.slice(0, start) + replacement + text.slice(end), start, end: start + replacement.length }
  }
  const marker = format === 'highlight' ? '==' : format === 'bold' ? '**' : '*'
  const selected = text.slice(start, end)
  if (start >= marker.length && text.slice(start - marker.length, start) === marker && text.slice(end, end + marker.length) === marker) {
    return { text: text.slice(0, start - marker.length) + selected + text.slice(end + marker.length), start: start - marker.length, end: end - marker.length }
  }
  return { text: text.slice(0, start) + marker + selected + marker + text.slice(end), start: start + marker.length, end: end + marker.length }
}

/** Pure layout shared by preview and PNG/PDF export. Disabled markup stays literal. */
export function formattedText(options: {
  text: string; formats: readonly TextFormat[]; x: number; y: number; width: number; height: number;
  fontSize: number; fontFamily: string; fontWeight: string; lineHeight: number;
  fill: string; highlightFill: string; measure: MeasureTextFn; align?: string;
  verticalAlign?: string;
}): SceneNode {
  const o = options
  const spans: SceneSpan[] = []
  const lineHeight = o.fontSize * o.lineHeight
  const maxLines = Math.max(1, Math.floor(o.height / lineHeight))
  let line = 0, left = 0, indent = 0, truncated = false
  const lines: SceneSpan[][] = [[]]
  const font = (r: Run) => ({ family: o.fontFamily, size: o.fontSize, weight: `${r.italic ? 'italic ' : ''}${r.bold ? '700' : o.fontWeight}` })
  const newline = () => {
    if (line + 1 >= maxLines) { truncated = true; return false }
    line++; left = indent; lines.push([]); return true
  }
  outer: for (const [index, raw] of o.text.split('\n').entries()) {
    indent = 0
    if (index && !newline()) break
    const list = o.formats.includes('list') && /^\s*(?:[-*] |\d+\. )/.test(raw)
    const content = list ? raw.replace(/^\s*(?:[-*] |\d+\. )/, '• ') : raw
    if (list) indent = o.measure('• ', { family: o.fontFamily, size: o.fontSize, weight: o.fontWeight })
    for (const r of parseFormattedText(content, o.formats)) {
      for (const chunk of r.text.split(/(\s+)/).filter(Boolean)) {
        const f = font(r)
        const width = o.measure(chunk, f)
        if (left > indent && left + width > o.width) {
          if (!newline()) break outer
          if (/^\s+$/.test(chunk)) continue
        }
        // Split long tokens rather than letting them escape the artwork bounds.
        const tokens = width > o.width - indent ? Array.from(chunk) : [chunk]
        for (const token of tokens) {
          const w = o.measure(token, f)
          if (left > indent && left + w > o.width && !newline()) break outer
          if (!left && /^\s+$/.test(token)) continue
          const span: SceneSpan = { text: token, x: o.x + left, y: o.y + line * lineHeight, fontSize: o.fontSize, fontFamily: o.fontFamily, fontWeight: f.weight, fill: r.highlight ? o.highlightFill : o.fill }
          lines[line].push(span); left += w
        }
      }
    }
  }
  if (truncated) {
    const lastLine = lines.at(-1)!
    let last = lastLine.at(-1)
    while (last) {
      const f = { family: last.fontFamily, size: last.fontSize, weight: last.fontWeight }
      last.text = last.text.trimEnd()
      if (last.x - o.x + o.measure(last.text + '…', f) <= o.width) { last.text += '…'; break }
      if (last.text.length) last.text = last.text.slice(0, -1)
      else { lastLine.pop(); last = lastLine.at(-1) }
    }
  }
  for (const row of lines) {
    const last = row.at(-1)
    const width = last ? last.x - o.x + o.measure(last.text, { family: last.fontFamily, size: last.fontSize, weight: last.fontWeight }) : 0
    const shift = o.align === 'center' ? (o.width - width) / 2 : o.align === 'right' ? o.width - width : 0
    const verticalShift = o.verticalAlign === 'bottom' ? Math.max(0, o.height - lines.length * lineHeight) : o.verticalAlign === 'middle' ? Math.max(0, (o.height - lines.length * lineHeight) / 2) : 0
    spans.push(...row.map(span => ({ ...span, x: span.x + shift, y: span.y + verticalShift })))
  }
  return { type: 'RichText', spans }
}
