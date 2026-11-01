import type { BannerTemplateDefinition } from './templates/banner-templates'
import type { BannerPage } from './studio-types'
import { readSource } from './panels/template-input-values'

const readyPalettes = [
  ['arang', 'Arang', '#161616', '#f5b33d'],
  ['indigo', 'Indigo', '#181b3a', '#a5b4fc'],
  ['hutan', 'Hutan', '#132b24', '#b8d9a0'],
  ['beri', 'Beri', '#2f1727', '#f4a6c8'],
  ['laut', 'Laut', '#102a36', '#7dd3fc'],
  ['kertas', 'Kertas', '#f5f0e8', '#9d6747'],
] as const

export function templateColorPalettes(template: BannerTemplateDefinition) {
  const sources = new Set(template.inputs.filter(input => input.type === 'color').map(input => input.source))
  const ready = sources.has('page.backgroundColor') && sources.has('page.highlightColor') ? readyPalettes.map(([id, label, background, accent]) => ({
    id, label, values: { 'page.backgroundColor': background, 'page.highlightColor': accent } as Record<string, string>,
  })) : []
  // Keep the original template-specific palettes available alongside the shared ones.
  return [...ready, ...template.inputs.filter(input => input.type === 'color-presets').flatMap(input =>
    (input.options ?? []).map(option => ({ ...option, id: `template-${input.id}-${option.id}` })),
  )]
}

export function selectedColorPalette(page: BannerPage, palettes: ReturnType<typeof templateColorPalettes>) {
  return palettes.find(option => Object.entries(option.values).every(([source, color]) => String(readSource(page, source)).toLowerCase() === color.toLowerCase()))?.id ?? null
}
