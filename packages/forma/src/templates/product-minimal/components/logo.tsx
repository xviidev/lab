import type { TemplateContext } from '../../template-context'
import type { SceneNode } from '../../scene'

export default function logo({ logo: img }: TemplateContext): SceneNode[] {
  return [{ type: 'Image', x: 476, y: 64, width: 128, height: 28, src: img }]
}
