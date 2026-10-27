import type { TemplateContext } from '../../template-context'
import type { SceneNode } from '../../scene'

export default function background({ palette: c }: TemplateContext): SceneNode[] {
  return [
    { type: 'Rect', x: 56,   y: 56,   width: 968, height: 1,    fill: c.rule },
    { type: 'Rect', x: 56,   y: 1294, width: 968, height: 1,    fill: c.rule },
    { type: 'Rect', x: 56,   y: 56,   width: 1,   height: 1238, fill: c.rule },
    { type: 'Rect', x: 1023, y: 56,   width: 1,   height: 1238, fill: c.rule },
    { type: 'Rect', x: 56,   y: 164,  width: 968, height: 1,    fill: c.rule },
  ]
}
