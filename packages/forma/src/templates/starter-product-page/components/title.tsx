import type { TemplateContext } from '../../template-context'
import type { SceneNode } from '../../scene'
import { richText } from '../../scene-helpers'

export default function title({ page, props, palette: c, measure }: TemplateContext): SceneNode[] {
  const plainTitle = page.title.replace(/\*/g, '')
  const fontSize = plainTitle.length > 56 ? 62 : plainTitle.length > 34 ? 72 : 82
  const x = Number(props.x ?? 88)
  const y = Number(props.y ?? 1038)
  const width = Number(props.width ?? 904)
  const height = Number(props.height ?? 215)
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
      lineHeight: 1.08,
      fill: c.foreground,
      highlightFill: c.accent,
      fontWeight: '800',
      measure,
    }),
  ]
}
