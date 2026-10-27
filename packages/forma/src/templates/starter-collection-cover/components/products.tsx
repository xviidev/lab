import type { TemplateContext } from '../../template-context'
import type { SceneNode } from '../../scene'
import { wrapLineCount, fitFontSize } from '../../scene-helpers'

function compactPrice(minPrice: number, maxPrice: number) {
  if (minPrice <= 0 && maxPrice <= 0) return ''
  const format = (price: number) =>
    price >= 1000
      ? `${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(price / 1000)}k`
      : new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(price)
  const min = format(minPrice || maxPrice)
  const max = format(maxPrice || minPrice)
  return `Rp ${min}${minPrice !== maxPrice && minPrice > 0 && maxPrice > 0 ? `–${max}` : ''}`
}

export default function products({
  page,
  images,
  palette: c,
  measure,
}: TemplateContext): SceneNode[] {
  const all = page.featuredProducts ?? (page.product ? [page.product] : [])
  const productList = all.slice(0, all.length > 5 ? 4 : 5)
  const overflowCount = all.length - productList.length
  const cta =
    typeof page.templateValues?.ctaText === 'string'
      ? page.templateValues.ctaText
      : 'CEK LINK DI BIO'
  const label =
    typeof page.templateValues?.codeLabel === 'string'
      ? page.templateValues.codeLabel
      : 'CARI NOMOR'
  const code = page.code || '—'

  const codeFontSize = fitFontSize(
    code,
    228,
    { family: 'Figtree', weight: '800' },
    { start: 116, min: 32, step: 2 },
    measure,
  )

  const nodes: SceneNode[] = [
    { type: 'Rect', x: 752, y: 424, width: 1, height: 870, fill: c.rule },
    { type: 'Rect', x: 752, y: 710, width: 272, height: 1, fill: c.rule },
    { type: 'Rect', x: 776, y: 458, width: 24, height: 3, fill: c.accent },
    {
      type: 'Text',
      x: 776,
      y: 480,
      width: 224,
      text: cta.toLocaleUpperCase('id-ID'),
      fontFamily: 'Space Grotesk',
      fontSize: 16,
      fontWeight: '600',
      fill: c.muted,
      ellipsis: true,
    },
    {
      type: 'Text',
      x: 776,
      y: 514,
      width: 224,
      text: label.toLocaleUpperCase('id-ID'),
      fontFamily: 'Space Grotesk',
      fontSize: 13,
      fontWeight: '500',
      fill: c.muted,
      ellipsis: true,
    },
    {
      type: 'Text',
      x: 774,
      y: 550,
      width: 228,
      height: 140,
      text: code,
      fontFamily: 'Figtree',
      fontSize: codeFontSize,
      fontWeight: '800',
      fill: c.accent,
      ellipsis: true,
    },
  ]

  if (productList.length > 0) {
    const rawSectionTitle =
      typeof page.templateValues?.coverSectionTitle === 'string'
        ? page.templateValues.coverSectionTitle
        : page.coverSectionTitle
    const sectionTitle = rawSectionTitle || 'PRODUK TERSEDIA'

    nodes.push({
      type: 'Text',
      x: 776,
      y: 742,
      width: 224,
      text: sectionTitle.toLocaleUpperCase('id-ID'),
      fontFamily: 'Oswald',
      fontSize: 13,
      fontWeight: 'bold',
      fill: c.muted,
      ellipsis: true,
    })

    productList.forEach((product, index) => {
      const y = 778 + index * 86
      const templateItemDetails = page.templateValues?.coverItemDetails as
        | Record<string, { name?: string; brand?: string }>
        | undefined
      const custom = templateItemDetails?.[product.id] ?? page.coverItemDetails?.[product.id]
      const icon = images[index + 1]
      const brand = custom?.brand ?? product.brandName ?? ''
      const name = custom?.name || product.name
      const nameY = y + (brand ? 14 : 0)
      const nameLines = wrapLineCount(
        name,
        170,
        { family: 'Space Grotesk', size: 13, weight: '500' },
        measure,
        2,
      )
      const priceY = nameY + nameLines * 16 + 4
      const price = compactPrice(product.minPrice, product.maxPrice)
      const contentHeight = price ? priceY + 10 - y : nameY + nameLines * 16 - y
      const iconY = y + (contentHeight - 40) / 2

      if (icon) {
        nodes.push({
          type: 'Image',
          x: 776,
          y: iconY,
          width: 40,
          height: 40,
          src: icon,
        })
      } else {
        nodes.push(
          {
            type: 'Line',
            x: 796,
            y: iconY,
            points: [0, 0, 0, 40],
            stroke: c.accent,
            strokeWidth: 1.5,
          },
          {
            type: 'Line',
            x: 776,
            y: iconY + 20,
            points: [0, 0, 40, 0],
            stroke: c.accent,
            strokeWidth: 1.5,
          },
          {
            type: 'Line',
            x: 782,
            y: iconY + 6,
            points: [0, 0, 28, 28],
            stroke: c.accent,
            strokeWidth: 1.5,
          },
          {
            type: 'Line',
            x: 810,
            y: iconY + 6,
            points: [0, 0, -28, 28],
            stroke: c.accent,
            strokeWidth: 1.5,
          },
        )
      }

      if (brand) {
        nodes.push({
          type: 'Text',
          x: 830,
          y,
          width: 170,
          text: brand.toLocaleUpperCase('id-ID'),
          fontFamily: 'Space Grotesk',
          fontSize: 10,
          fontWeight: '500',
          fill: c.muted,
          ellipsis: true,
        })
      }

      nodes.push(
        {
          type: 'Text',
          x: 830,
          y: nameY,
          width: 170,
          height: 34,
          text: name,
          fontFamily: 'Space Grotesk',
          fontSize: 13,
          fontWeight: '500',
          lineHeight: 1.2,
          fill: c.foreground,
          ellipsis: true,
        },
        {
          type: 'Text',
          x: 830,
          y: priceY,
          width: 170,
          text: price,
          fontFamily: 'Space Grotesk',
          fontSize: 10,
          fontWeight: '500',
          fill: c.muted,
          ellipsis: true,
        },
      )
    })

    if (overflowCount > 0) {
      nodes.push({
        type: 'Text',
        x: 830,
        y: 778 + productList.length * 86 + 25,
        width: 170,
        text: `${overflowCount}+ lainnya`,
        fontFamily: 'Space Grotesk',
        fontSize: 11,
        fontWeight: '500',
        fill: c.muted,
        ellipsis: true,
      })
    }
  } else {
    nodes.push({
      type: 'Text',
      x: 792,
      y: 780,
      width: 210,
      text: 'BELUM ADA ITEM',
      fontFamily: 'Space Grotesk',
      fontSize: 13,
      fill: c.muted,
      align: 'center',
    })
  }

  if (page.totalPages > 1) {
    nodes.push(
      { type: 'Rect', x: 752, y: 1198, width: 272, height: 1, fill: c.rule },
      {
        type: 'Text',
        x: 776,
        y: 1224,
        text: 'GESER UNTUK',
        fontFamily: 'Space Grotesk',
        fontSize: 13,
        fontWeight: '500',
        fill: c.muted,
      },
      {
        type: 'Text',
        x: 776,
        y: 1246,
        text: 'LIHAT DETAIL',
        fontFamily: 'Space Grotesk',
        fontSize: 13,
        fontWeight: '500',
        fill: c.muted,
      },
      {
        type: 'Line',
        x: 960,
        y: 1250,
        points: [0, 0, 40, 0, 32, -8, 40, 0, 32, 8],
        stroke: c.accent,
        strokeWidth: 2,
        lineCap: 'round',
        lineJoin: 'round',
      },
    )
  }

  nodes.push(
    { type: 'Rect', x: 56, y: 424, width: 968, height: 1, fill: c.rule },
    { type: 'Rect', x: 56, y: 1294, width: 968, height: 1, fill: c.rule },
    { type: 'Rect', x: 56, y: 424, width: 1, height: 870, fill: c.rule },
    { type: 'Rect', x: 1023, y: 424, width: 1, height: 870, fill: c.rule },
  )

  return nodes
}
