import { describe, expect, it } from 'vitest'
import { PAGE_KINDS, applyPageTemplate, pageKind, templatesForKind } from './page-kinds'
import type { BannerPage } from './studio-types'
import { formattedText } from './templates/formatted-text'
import meta, { listPosition } from './templates/ranked-list/components/meta'
import { restorePageText } from './studio-document'
import { getBannerTemplate } from './templates/banner-templates'
import { createPageDraft, createLibraryFillDraft } from './panels/template-input-values'
import type { TemplateContext } from './templates/template-context'

const page = (id: string, templateId: string): BannerPage => ({
  id, templateId, type: templateId === 'starter-collection-cover' ? 'cover' : 'content',
  title: 'Judul edit', label: 'Halaman', image: 'data:image/png;base64,AA==',
  code: '007', pageNumber: 1, totalPages: 1, backgroundColor: '#161616', highlightColor: '#ffaa00',
  zoom: 1, offsetX: 0, offsetY: 0, templateValues: { subtitle: 'Teks edit' },
  designLayers: [{ id: 'custom', name: 'Manual', visible: true, locked: false, objects: [] }],
})

describe('page kinds and template changes', () => {
  it('provides matching templates for all six kinds, including legacy collections', () => {
    expect(PAGE_KINDS).toHaveLength(6)
    for (const kind of PAGE_KINDS) {
      expect(templatesForKind(kind.value).length).toBeGreaterThan(0)
      for (const template of templatesForKind(kind.value)) expect(pageKind(page('a', template.id))).toBe(kind.value)
    }
    expect(templatesForKind('cover').map(template => template.id)).toEqual(expect.arrayContaining(['tiktok-cover', 'product-cover']))
    expect(pageKind(page('legacy', 'starter-collection-cover'))).toBe('collection')
  })
  it('changes kind atomically without losing edited content or manual layers', () => {
    const original = page('a', 'tiktok-cover')
    const changed = applyPageTemplate([original], 'a', 'ranked-list')[0]
    expect(pageKind(changed)).toBe('list')
    expect(changed.title).toBe(original.title)
    expect(changed.image).toBe(original.image)
    expect(changed.code).toBe('007')
    expect(changed.templateValues?.subtitle).toBe('Teks edit')
    expect(changed.designLayers).toEqual(original.designLayers)
    expect(pageKind(original)).toBe('cover')
    expect(pageKind(JSON.parse(JSON.stringify(changed)) as BannerPage)).toBe('list')
  })
  it('edits the same title and subtitle across cover switches, including an explicitly empty subtitle', () => {
    const template = getBannerTemplate('studio-caseflip-cover')!
    const sources = template.inputs.filter(i => i.type === 'textarea').map(i => i.source)
    expect(sources).toEqual(['page.title', 'templateValues.subtitle'])
    const bindings = template.layout!.layers.flatMap(l => l.nodes.flatMap(n => n.children?.map(c => c.props?.text) ?? []))
    expect(bindings).toEqual(sources.map(bind => ({ bind })))

    const original = page('a', 'tiktok-cover')
    const cover = applyPageTemplate([original], 'a', template.id)[0]
    expect([cover.title, cover.templateValues?.subtitle]).toEqual(['Judul edit', 'Teks edit'])
    const edited = { ...cover, ...createPageDraft(cover, { [sources[0]]: '**Baru**', [sources[1]]: '' }) }
    const other = applyPageTemplate([edited], 'a', 'product-cover')[0]
    const back = applyPageTemplate([other], 'a', template.id)[0]
    for (const p of [other, back]) expect([p.title, p.templateValues?.subtitle]).toEqual(['**Baru**', ''])
  })
  it('restores older Caseflip edits once and keeps shared captions ahead of sample text', () => {
    const old = { ...page('a', 'studio-caseflip-cover'), templateValues: {
      subtitle: 'Teks edit', caseName: '**Judul lama**', caseVariant: '', note: 'catatan',
    } }
    const restored = restorePageText(old)
    expect(restored.title).toBe('**Judul lama**')
    expect(restored.templateValues).toEqual({ subtitle: '', note: 'catatan' })
    expect(restorePageText(restored)).toBe(restored)
    const samples = restorePageText({ ...old, templateValues: { subtitle: 'Teks edit', caseName: 'Nano Glaze', caseVariant: 'Red Wine' } })
    expect([samples.title, samples.templateValues?.subtitle]).toEqual(['Judul edit', 'Teks edit'])
    const switched = restorePageText({ ...old, templateId: 'tiktok-cover' })
    expect([switched.title, switched.templateValues?.subtitle]).toEqual(['Judul edit', 'Teks edit'])
  })
  it('applies to pages of the same semantic kind, not all legacy content layouts', () => {
    const originals = [page('a', 'tiktok-cover'), page('b', 'tiktok-cover'), page('c', 'editorial'), page('d', 'ranked-list'), page('e', 'fly-cta')]
    const changed = applyPageTemplate(originals, 'a', 'tiktok-cover', true)
    expect(changed[0]).not.toBe(originals[0])
    expect(changed[1]).not.toBe(originals[1])
    expect(changed.slice(2)).toEqual(originals.slice(2))
    expect(changed[2]).toBe(originals[2])
  })
})

it('anchors one- and three-line titles to the same lower edge', () => {
  const render = (text: string) => formattedText({ text, formats: ['highlight'], x: 100, y: 908, width: 880, height: 276, fontSize: 90, fontFamily: 'Bricolage Grotesque Variable', fontWeight: '700', lineHeight: 1, fill: '#fff', highlightFill: '#fa0', verticalAlign: 'bottom', measure: value => value.length * 30 })
  const single = render('Judul'), multi = render('Judul\n==Dua==\nTiga')
  if (single.type !== 'RichText' || multi.type !== 'RichText') throw new Error('Expected rich text')
  expect(single.spans[0].y).toBe(multi.spans.at(-1)?.y)
  expect(single.spans[0].y + 90).toBe(1184)
  expect(multi.spans[0].y).toBeLessThan(single.spans[0].y)
})

it('renders one item and its position, with optional explicit product fill', () => {
  const p = page('a', 'ranked-list')
  p.templateValues = { itemNumber: '03', itemTotal: '07', itemLabel: 'PILIHAN' }
  const context: TemplateContext = { page: p, props: {}, images: [], logo: {} as HTMLImageElement,
    measure: value => value.length * 15, palette: { background: '#161616', accent: '#fa0', foreground: '#fff', muted: '#aaa', rule: '#555' } }
  const nodes = meta(context)
  expect(nodes.filter(node => node.type === 'Text').map(node => node.type === 'Text' && node.text)).toEqual(['03 / 07', '03', 'PILIHAN 03'])
  expect(listPosition({ itemNumber: '99', itemTotal: '07' })).toEqual({ current: '07', total: '07' })
  expect(listPosition({ itemNumber: 'abc', itemTotal: '-1' })).toEqual({ current: '01', total: '05' })
  const product = { id: 'p', name: 'Produk pilihan', image: 'data:image/png;base64,AA==', minPrice: 1000, maxPrice: 1000 }
  const draft = createLibraryFillDraft(p, 'page.product', product)
  expect(draft.title).toBe(product.name)
  expect(draft.image).toBe(product.image)
  expect(p.templateValues.itemNumber).toBe('03')
})
