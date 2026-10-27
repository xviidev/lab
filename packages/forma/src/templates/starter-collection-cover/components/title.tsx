import type { TemplateContext } from '../../template-context'
import type { SceneNode } from '../../scene'
import { richText } from '../../scene-helpers'

export default function title({ page, props, palette: c, measure }: TemplateContext): SceneNode[] {
  const plainTitle = page.title.replace(/\*/g, '')
  const fontSize = plainTitle.length > 72 ? 56 : plainTitle.length > 44 ? 66 : 76
  const x = Number(props.x ?? 80)
  const y = Number(props.y ?? 200)
  const width = Number(props.width ?? 904)
  const height = Number(props.height ?? 212)
  const fontFamily = String(props.fontFamily ?? 'Figtree')

  return [
    richText({
      text: page.title,
      x,
      y,
      width,
      height,
      fontFamily,
      fontSize: Number(props.fontSize ?? fontSize),
      lineHeight: 1.04,
      fill: c.foreground,
      highlightFill: c.accent,
      fontWeight: '800',
      measure,
    }),
  ]
}
