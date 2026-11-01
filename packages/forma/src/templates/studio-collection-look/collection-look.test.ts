import { expect, it } from 'vitest'
import { containImageBounds } from '../image-fit'
import { getBannerTemplate, getDefaultBannerTemplateIdForLayout } from '../banner-templates'
import type { BannerPage, BannerProduct } from '../../studio-types'
import { lookDetail } from './look-data'
import detail from './components/product-detail'
import palette from './components/palette'
import type { TemplateContext } from '../template-context'
import { createPageDraft } from '../../panels/template-input-values'

const product: BannerProduct = { id: 'p', name: 'Nama katalog', image: 'data:image/png;base64,AA==', categoryName: 'Rajut', minPrice: 100, maxPrice: 100 }
const page: BannerPage = { id: 'a', templateId: 'studio-collection-look', type: 'cover', label: 'Look', title: 'Earth Tone', image: product.image, code: '007', pageNumber: 1, totalPages: 1, zoom: 1, offsetX: 0, offsetY: 0, backgroundColor: '#f5f0e8', highlightColor: '#788366', featuredProducts: [product] }

it('contains portrait and landscape product photos without stretching or cropping', () => {
  const slot = { x: 604, y: 0, width: 144, height: 160 }
  expect(containImageBounds(slot, { width: 400, height: 800 })).toEqual({ x: 636, y: 0, width: 80, height: 160 })
  expect(containImageBounds(slot, { width: 800, height: 400 })).toEqual({ x: 604, y: 44, width: 144, height: 72 })
  expect(containImageBounds(slot, { width: 0, height: 0 }).width).toBe(0)
})

it('keeps edited product details and swatches local to each product after reordering', () => {
  const draft = createPageDraft(page, { 'templateValues.lookDetails.p.name': 'Knit Vest Matcha', 'templateValues.lookDetails.p.note': 'Rajut ringan untuk sehari-hari.', 'templateValues.lookDetails.p.color': '#abc' })
  const next = { ...page, ...draft }
  expect(lookDetail(next, product)).toEqual({ name: 'Knit Vest Matcha', note: 'Rajut ringan untuk sehari-hari.', color: '#aabbcc' })
  expect(lookDetail(page, product).name).toBe('Nama katalog')
  const parsed = JSON.parse(JSON.stringify({ ...next, featuredProducts: [{ ...product, id: 'q' }, product] })) as BannerPage
  expect(lookDetail(parsed, parsed.featuredProducts![1]).name).toBe('Knit Vest Matcha')
})

it('registers a separate collection design with four real product photos and preserves the old default', () => {
  const template = getBannerTemplate('studio-collection-look')!
  expect(template.pageKind).toBe('collection')
  expect(template.canvas).toEqual({ width: 1080, height: 1350, aspectRatio: '4:5' })
  const repeater = template.layout!.layers.find(layer => layer.id === 'products')!.nodes[0]
  expect(repeater.each?.limit).toBe(4)
  expect(repeater.children![0].image).toEqual({ bind: 'item.image' })
  expect(repeater.children![0].attrs?.fit).toBe('contain')
  expect(getDefaultBannerTemplateIdForLayout('cover')).toBe('starter-collection-cover')
})

it('renders product notes, swatches and overflow while preserving all selected products', () => {
  const many = { ...page, featuredProducts: Array.from({ length: 6 }, (_, i) => ({ ...product, id: String(i) })) }
  const ctx: TemplateContext = { page: many, props: { product }, images: [], logo: {} as HTMLImageElement, measure: text => text.length * 10, palette: { background: '#f5f0e8', foreground: '#171717', accent: '#788366', muted: '#777777', rule: '#dddddd' } }
  const nodes = detail(ctx)
  expect(nodes.filter(node => node.type === 'RichText')).toHaveLength(2)
  expect(palette(ctx).some(node => node.type === 'Text' && node.text === '+2 produk')).toBe(true)
  expect(many.featuredProducts).toHaveLength(6)
})
