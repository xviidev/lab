import type { BannerPage } from './studio-types'
import { BANNER_TEMPLATES, getBannerTemplate, getBannerTemplateInputDefaults, type BannerTemplateDefinition, type BannerPageKind } from './templates/banner-templates'

export const PAGE_KINDS: ReadonlyArray<{ value: BannerPageKind; label: string }> = [
  { value: 'cover', label: 'Cover' }, { value: 'content', label: 'Content' },
  { value: 'list', label: 'List' }, { value: 'collection', label: 'Collection' },
  { value: 'product', label: 'Product' }, { value: 'cta', label: 'CTA' },
]

export function templatePageKind(template: BannerTemplateDefinition): BannerPageKind {
  return template.pageKind ?? (template.category === 'Koleksi' ? 'collection' : template.role)
}

export function pageKind(page: BannerPage): BannerPageKind {
  const template = getBannerTemplate(page.templateId)
  return template ? templatePageKind(template) : page.type
}

export function templatesForKind(kind: BannerPageKind) {
  return BANNER_TEMPLATES.filter(template => templatePageKind(template) === kind)
}

/** Change layout and type in one history transaction, retaining all edited content. */
export function applyPageTemplate(pages: readonly BannerPage[], activeId: string, templateId: string, allPages = false): BannerPage[] {
  const template = getBannerTemplate(templateId)
  const active = pages.find(page => page.id === activeId)
  if (!template || !active) return [...pages]
  const kind = pageKind(active)
  const defaults = getBannerTemplateInputDefaults(template)
  return pages.map(page => (allPages ? pageKind(page) === kind : page.id === activeId) ? {
    ...page,
    templateId,
    type: template.pageLayouts.includes(page.type) ? page.type : template.pageLayouts[0],
    hiddenLayers: [],
    templateValues: { ...defaults.templateValues, ...page.templateValues },
  } : page)
}
