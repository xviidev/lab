import type { TemplateComponent } from '../../template-context'

export function listPosition(values: Record<string, unknown> = {}) {
  const integer = (value: unknown, fallback: number) => {
    const number = Number(value)
    return Number.isFinite(number) && number >= 1 ? Math.min(100, Math.floor(number)) : fallback
  }
  const total = integer(values.itemTotal, 5)
  const current = Math.min(total, integer(values.itemNumber, 1))
  return { current: String(current).padStart(2, '0'), total: String(total).padStart(2, '0') }
}

const meta: TemplateComponent = ({ page, palette }) => {
  const { current, total } = listPosition(page.templateValues)
  const label = String(page.templateValues?.itemLabel ?? 'PILIHAN')
  return [
    { type: 'Text', x: 760, y: 100, width: 220, height: 32, text: `${current} / ${total}`, fontFamily: 'Space Grotesk', fontSize: 26, fontWeight: '700', fill: palette.accent, align: 'right' },
    { type: 'Text', x: 770, y: 524, width: 194, height: 155, text: current, fontFamily: 'Space Grotesk', fontSize: 150, fontWeight: '700', fill: '#ffffff', align: 'right' },
    { type: 'Rect', x: 100, y: 714, width: 360, height: 40, fill: palette.accent },
    { type: 'Text', x: 114, y: 724, width: 332, height: 24, text: `${label} ${current}`, fontFamily: 'Space Grotesk', fontSize: 18, fontWeight: '700', fill: '#161616', wrap: 'none', ellipsis: true },
  ]
}

export default meta
