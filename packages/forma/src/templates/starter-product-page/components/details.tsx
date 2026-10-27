import type { TemplateContext } from '../../template-context'
import type { SceneNode } from '../../scene'
import { formatPriceRange } from '@/lib/utils'
import { formatProductPageCounter } from '../../../studio-document'

export default function details({
  page,
  images,
  palette: c,
}: TemplateContext): SceneNode[] {
  const product = page.product
  const counter = formatProductPageCounter(page)
  const path = (page.categoryLabel || '').split(' / ').filter(Boolean)
  const category = (
    product?.categoryName ||
    path.at(-1) ||
    'Produk'
  ).toLocaleUpperCase('id-ID')
  const parent = (
    product?.categoryParentName ||
    (path.length > 1 ? path.slice(0, -1).join(' / ') : '')
  ).toLocaleUpperCase('id-ID')

  const nodes: SceneNode[] = [
    { type: 'Rect', x: 56, y: 164, width: 968, height: 1, fill: c.rule },
    { type: 'Rect', x: 56, y: 164, width: 1, height: 830, fill: c.rule },
    { type: 'Rect', x: 1023, y: 164, width: 1, height: 830, fill: c.rule },
    { type: 'Rect', x: 720, y: 164, width: 1, height: 830, fill: c.rule },
    { type: 'Rect', x: 720, y: 430, width: 304, height: 1, fill: c.rule },
    {
      type: 'Text',
      x: 752,
      y: 100,
      width: 240,
      text: counter,
      fontFamily: 'Space Grotesk',
      fontSize: 18,
      fontWeight: '700',
      fill: c.foreground,
      ellipsis: true,
    },
    {
      type: 'Text',
      x: 752,
      y: 198,
      text: 'HARGA',
      fontFamily: 'Space Grotesk',
      fontSize: 13,
      fontWeight: '600',
      fill: c.muted,
    },
    {
      type: 'Text',
      x: 752,
      y: 232,
      width: 240,
      height: 58,
      text: product ? formatPriceRange(product.minPrice, product.maxPrice) : '',
      fontFamily: 'Space Grotesk',
      fontSize: 22,
      fontWeight: '600',
      lineHeight: 25 / 22,
      fill: c.foreground,
      ellipsis: true,
    },
  ]

  if (product?.rating != null) {
    nodes.push(
      {
        type: 'Text',
        x: 752,
        y: 302,
        text: 'RATING',
        fontFamily: 'Space Grotesk',
        fontSize: 12,
        fontWeight: '600',
        fill: c.muted,
      },
      {
        type: 'Text',
        x: 752,
        y: 328,
        text: '★',
        fontFamily: 'Space Grotesk',
        fontSize: 22,
        fontWeight: '600',
        fill: c.accent,
      },
      {
        type: 'Text',
        x: 780,
        y: 326,
        text: product.rating.toFixed(1),
        fontFamily: 'Space Grotesk',
        fontSize: 24,
        fontWeight: '700',
        fill: c.foreground,
      },
    )

    if (product.reviewsCount && product.reviewsCount > 0) {
      nodes.push({
        type: 'Text',
        x: 752,
        y: 362,
        width: 240,
        text: `${product.reviewsCount.toLocaleString('id-ID')} ULASAN`,
        fontFamily: 'Space Grotesk',
        fontSize: 12,
        fontWeight: '500',
        fill: c.muted,
        ellipsis: true,
      })
    }
  }

  const categoryIcon = images[1]
  if (categoryIcon) {
    nodes.push({
      type: 'Image',
      x: 752,
      y: 592,
      width: 240,
      height: 240,
      src: categoryIcon,
      opacity: 0.06,
    })
  } else {
    nodes.push(
      {
        type: 'Line',
        x: 872,
        y: 592,
        points: [0, 0, 0, 240],
        stroke: c.accent,
        strokeWidth: 11,
        opacity: 0.06,
      },
      {
        type: 'Line',
        x: 752,
        y: 712,
        points: [0, 0, 240, 0],
        stroke: c.accent,
        strokeWidth: 11,
        opacity: 0.06,
      },
      {
        type: 'Line',
        x: 777,
        y: 592,
        points: [0, 0, 190, 240],
        stroke: c.accent,
        strokeWidth: 11,
        opacity: 0.06,
      },
      {
        type: 'Line',
        x: 777,
        y: 832,
        points: [0, 0, 190, -240],
        stroke: c.accent,
        strokeWidth: 11,
        opacity: 0.06,
      },
    )
  }

  const groupChildren: SceneNode[] = []
  if (parent) {
    groupChildren.push({
      type: 'Text',
      x: -230,
      y: -32,
      width: 460,
      height: 24,
      text: parent,
      fontFamily: 'Space Grotesk',
      fontSize: 15,
      fontWeight: '600',
      fill: c.muted,
      align: 'center',
      ellipsis: true,
    })
  }
  groupChildren.push({
    type: 'Text',
    x: -230,
    y: 0,
    width: 460,
    height: 52,
    text: category,
    fontFamily: 'Figtree',
    fontSize: category.length > 24 ? 30 : 38,
    fontWeight: '800',
    fill: c.foreground,
    align: 'center',
    ellipsis: true,
  })

  nodes.push({
    type: 'Group',
    x: 800,
    y: 712,
    rotation: -90,
    children: groupChildren,
  })

  nodes.push({
    type: 'Rect',
    x: 56,
    y: 994,
    width: 968,
    height: 1,
    fill: c.rule,
  })

  return nodes
}
