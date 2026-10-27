import type { TemplateContext } from '../../template-context'
import type { SceneNode } from '../../scene'

export default function photo({ page, images }: TemplateContext): SceneNode[] {
  const img = images[0]
  if (!img) return []

  const x = 200
  const y = 136
  const width = 680
  const height = 850
  const scale = Math.max(width / img.width, height / img.height) * page.zoom
  const sourceWidth = width / scale
  const sourceHeight = height / scale
  const maxX = Math.max(0, img.width - sourceWidth)
  const maxY = Math.max(0, img.height - sourceHeight)

  return [{
    type: 'Image',
    x,
    y,
    width,
    height,
    src: img,
    crop: {
      x: Math.max(0, maxX / 2 - (page.offsetX / 100 * maxX) / 2),
      y: Math.max(0, maxY / 2 - (page.offsetY / 100 * maxY) / 2),
      width: sourceWidth,
      height: sourceHeight,
    },
  }]
}
