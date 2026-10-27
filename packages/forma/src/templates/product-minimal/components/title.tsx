import type { TemplateContext } from '../../template-context'
import type { SceneNode } from '../../scene'
import { richText } from '../../scene-helpers'

export default function title({ page, props, palette: c, measure }: TemplateContext): SceneNode[] {
  const plainTitle = page.title.replace(/\*/g, '')
  const fontSize = plainTitle.length > 48 ? 52 : plainTitle.length > 30 ? 56 : 60

  return [richText({
    text: page.title,
    x: Number(props.x ?? 120),
    y: Number(props.y ?? 1036),
    width: Number(props.width ?? 840),
    height: Number(props.height ?? 140),
    fontFamily: String(props.fontFamily ?? 'Figtree'),
    fontSize,
    lineHeight: 1.04,
    fill: c.foreground,
    highlightFill: c.accent,
    fontWeight: '600',
    align: String(props.align ?? 'center') as 'left' | 'center' | 'right',
    measure,
  })]
}
