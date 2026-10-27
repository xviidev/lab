import type { TemplateContext } from '../../template-context'
import type { SceneNode } from '../../scene'
import { formatPriceRange } from '@/lib/utils'

export default function details({ page, palette: c }: TemplateContext): SceneNode[] {
  const product = page.product
  const path = (page.categoryLabel || '').split(' / ').filter(Boolean)
  const category = product?.categoryName || path.at(-1) || ''
  const brand = product?.brandName || ''
  const metadata = [brand, category].filter(Boolean).join(' · ').toLocaleUpperCase('id-ID')
  const price = product ? formatPriceRange(product.minPrice, product.maxPrice) : ''
  const nodes: SceneNode[] = []

  if (metadata) {
    nodes.push({
      type: 'Text',
      x: 120,
      y: 1192,
      width: 840,
      height: 20,
      text: metadata,
      fontFamily: 'Space Grotesk',
      fontSize: 13,
      fontWeight: '500',
      fill: c.muted,
      align: 'center',
      ellipsis: true,
    })
  }

  if (price) {
    nodes.push({
      type: 'Text',
      x: 120,
      y: 1224,
      width: 840,
      height: 26,
      text: price,
      fontFamily: 'Space Grotesk',
      fontSize: 17,
      fontWeight: '600',
      fill: c.foreground,
      align: 'center',
      ellipsis: true,
    })
  }

  return nodes
}
