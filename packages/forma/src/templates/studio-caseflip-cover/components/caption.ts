import { formattedText, parseFormattedText } from '../../formatted-text'
import type { TemplateComponent } from '../../template-context'

const formats = ['highlight', 'bold', 'italic'] as const

const caption: TemplateComponent = ({ props, measure }) => {
  const text = String(props.text ?? '').trim().toLocaleUpperCase('id')
  if (!text) return []

  const width = Number(props.width)
  const height = Number(props.height)
  const fontFamily = String(props.fontFamily)
  const size = Number(props.size)
  const lines = text.split('\n')
  const baseWeight = String(props.weight ?? 600)
  const widths = lines.map(line => parseFormattedText(line, formats).reduce((sum, run) => {
    const weight = (run.italic ? 'italic ' : '') + (run.bold ? '700' : baseWeight)
    return sum + measure(run.text, { family: fontFamily, size, weight })
  }, 0))
  const lineHeight = 1.08
  const fontSize = Math.min(size, size * (width - 2) / Math.max(1, ...widths), height / (lines.length * lineHeight))
  const node = formattedText({
    text, formats, x: 0, y: 0, width, height: height + 1, align: 'left', fontFamily, fontWeight: baseWeight,
    fontSize, lineHeight, fill: String(props.fill), highlightFill: String(props.highlightFill), measure,
  })
  return [node]
}

export default caption
