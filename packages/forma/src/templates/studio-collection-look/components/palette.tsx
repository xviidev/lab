import type { TemplateComponent } from '../../template-context'
import type { SceneNode } from '../../scene'
import { lookDetail } from '../look-data'

const palette: TemplateComponent = ({ page, palette: colors }) => {
  const products = (page.featuredProducts ?? (page.product ? [page.product] : [])).slice(0, 4)
  const overrides = page.templateValues?.lookDetails as Record<string, { color?: string }> | undefined
  const swatches = products.some(product => overrides?.[product.id]?.color)
    ? products.map(product => lookDetail(page, product).color)
    : [colors.background, colors.accent, colors.muted, colors.foreground]
  const total = page.featuredProducts?.length ?? (page.product ? 1 : 0)
  const nodes: SceneNode[] = [
    { type: 'Line', x: 604, y: 1170, points: [0, 0, 424, 0], stroke: colors.rule, strokeWidth: 1 },
    { type: 'Text', x: 604, y: 1200, width: 424, height: 24, text: 'PALET WARNA', fontFamily: 'Space Grotesk', fontSize: 15, fontWeight: '500', fill: colors.muted },
    ...swatches.map((fill, index): SceneNode => ({ type: 'Rect', x: 604 + index * 48, y: 1242, width: 26, height: 26, cornerRadius: 13, fill, stroke: colors.rule, strokeWidth: 1 })),
  ]
  if (total > 4) nodes.push({ type: 'Text', x: 816, y: 1246, width: 212, height: 24, text: `+${total - 4} produk`, fontFamily: 'Outfit Variable', fontSize: 16, fontWeight: '400', fill: colors.muted, align: 'right' })
  return nodes
}

export default palette
