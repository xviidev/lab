import { expect, it } from 'vitest'
import { templateColorPalettes, selectedColorPalette } from './color-palettes'
import { getBannerTemplate } from './templates/banner-templates'
import { createPageDraft } from './panels/template-input-values'
import { applyStudioPageDraft } from './studio-document'
import type { BannerPage } from './studio-types'

it('adds six palettes while retaining original template choices', () => {
  const template = getBannerTemplate('starter-product-page')!
  const palettes = templateColorPalettes(template)
  const original = template.inputs.flatMap(input => input.type === 'color-presets' ? input.options ?? [] : [])
  expect(palettes).toHaveLength(6 + original.length)
  for (const option of original) expect(palettes.some(palette => JSON.stringify(palette.values) === JSON.stringify(option.values))).toBe(true)
  expect(new Set(palettes.map(palette => palette.id)).size).toBe(palettes.length)
})

it('applies both colors in one draft without changing page content or separate colors', () => {
  const palettes = templateColorPalettes(getBannerTemplate('tiktok-cover')!)
  const page: BannerPage = { id: 'a', templateId: 'tiktok-cover', type: 'content', title: 'Judul edit', label: 'Sampul', image: 'data:image/png;base64,AA==', code: '', pageNumber: 1, totalPages: 1, backgroundColor: '#121212', highlightColor: '#ffffff', zoom: 1, offsetX: 0, offsetY: 0, templateValues: { ink: '#334455' } }
  const indigo = palettes.find(palette => palette.id === 'indigo')!
  const draft = createPageDraft(page, indigo.values)
  expect(Object.keys(draft).sort()).toEqual(['backgroundColor', 'highlightColor'])
  const next = applyStudioPageDraft(page, draft)
  expect(selectedColorPalette(next, palettes)).toBe('indigo')
  expect(next.title).toBe(page.title)
  expect(next.image).toBe(page.image)
  expect(next.templateValues).toEqual(page.templateValues)
  expect(selectedColorPalette(page, palettes)).toBeNull()
  expect(selectedColorPalette({ ...next, highlightColor: next.highlightColor.toUpperCase() }, palettes)).toBe('indigo')
})
