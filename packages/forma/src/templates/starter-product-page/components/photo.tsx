import type { TemplateContext } from '../../template-context'
import type { SceneNode } from '../../scene'

export default function photo({ page, images }: TemplateContext): SceneNode[] {
  const img = images[0]
  if (!img) return []
  const W = 664, H = 830
  const scale = Math.max(W / img.width, H / img.height) * page.zoom
  const sw = W / scale, sh = H / scale
  const maxX = Math.max(0, img.width - sw)
  const maxY = Math.max(0, img.height - sh)
  return [{
    type: 'Image',
    x: 56,
    y: 164,
    width: W,
    height: H,
    src: img,
    crop: {
      x: Math.max(0, maxX / 2 - (page.offsetX / 100 * maxX) / 2),
      y: Math.max(0, maxY / 2 - (page.offsetY / 100 * maxY) / 2),
      width: sw,
      height: sh,
    },
  }]
}
