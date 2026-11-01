import type { TemplateComponent } from './template-context'
import type { TextFormat } from './formatted-text'

export type BannerTargetType = 'product' | 'collection' | 'content'
export type BannerTemplateId = string
export type BannerTemplateCategory = 'Produk' | 'Koleksi' | 'Konten'
export type BannerPageLayoutId = 'cover' | 'product' | 'content'
export type BannerPageKind = 'cover' | 'content' | 'list' | 'collection' | 'product' | 'cta'

export interface BannerTemplateFont {
  family: string
  weights: number[]
}

export type BannerTemplateInput = {
  id: string
  label: string
  source: string
  sources?: string[]
  type:
    | 'text'
    | 'textarea'
    | 'icon'
    | 'image'
    | 'range'
    | 'color'
    | 'color-presets'
    | 'product-list'
    | 'product'
    | 'collection'
  section: { id: string; label: string }
  description?: string
  defaultValue?: unknown
  placeholder?: string
  maxLength?: number
  rows?: number
  /** Omit for legacy text; an empty array disables all rich text formats. */
  formats?: TextFormat[]
  actions?: Array<'highlight'>
  actionLabels?: Partial<Record<'highlight', string>>
  min?: number
  max?: number
  step?: number
  displayMultiplier?: number
  unit?: string
  reset?: { label: string; values: Record<string, number> }
  actionLabel?: string
  selectedActionLabel?: string
  options?: Array<{
    id: string
    label: string
    values: Record<string, string>
  }>
  maxVisible?: number
  reserveOverflowSlot?: boolean
  overflowDescription?: string
  fields?: Array<{
    id: string
    label: string
    type?: 'text' | 'color'
    source: string
    override: string
    maxLength?: number
    placeholder?: string
  }>
  icon?: {
    label: string
    source: string
    fallbackSource: string
    defaultValue: { name: string; color: string }
  }
}

export type BannerTemplateComponent = {
  id: string
  label: string
  kind:
    | 'background'
    | 'image'
    | 'logo'
    | 'text'
    | 'icon'
    | 'product-list'
    | 'price'
    | 'rating'
  editable: boolean
  inputId?: string
  position?: Partial<
    Record<
      BannerPageLayoutId,
      { x: number; y: number; width: number; height: number }
    >
  >
}

export interface BannerTemplateLayout {
  heroImage: { x: number; y: number; width: number; height: number }
  title: { x: number; y: number; width: number; maxLines: number }
}

export type BannerTemplateBoundValue = {
  bind: string
  format?:
    | 'uppercase'
    | 'price'
    | 'compact-price'
    | 'counter'
    | 'product-counter'
    | 'rating'
    | 'reviews'
  fallback?: string
}

export type BannerTemplateNode = {
  id: string
  type: 'Rect' | 'Text' | 'Image' | 'Line' | 'Group' | 'Component'
  component?: string
  attrs?: Record<string, unknown>
  props?: Record<string, unknown>
  text?: string | BannerTemplateBoundValue
  image?: string | BannerTemplateBoundValue
  visibleWhen?: string
  each?: { bind: string; as: string; limit?: number; stepY?: number }
  children?: BannerTemplateNode[]
}

export interface BannerTemplateLayer {
  id: string
  nodes: BannerTemplateNode[]
}

export interface BannerTemplateLayoutDocument {
  layers: BannerTemplateLayer[]
}

/** @deprecated Use TemplateComponent from './template-context' instead */
export type { TemplateComponent }

export interface BannerTemplateDefinition {
  id: BannerTemplateId
  name: string
  description: string
  category: BannerTemplateCategory
  version: number
  renderer?: string
  role: BannerPageLayoutId
  /** User-facing page kind, independent of legacy artwork layout roles. */
  pageKind?: BannerPageKind
  pageLabel?: string
  canvas: { width: number; height: number; aspectRatio?: string }
  fonts: readonly BannerTemplateFont[]
  layout?: BannerTemplateLayoutDocument
  componentModules?: Readonly<Record<string, TemplateComponent>>
  assets?: Readonly<Record<string, string>>
  layers: readonly string[]
  inputs: readonly BannerTemplateInput[]
  components: readonly BannerTemplateComponent[]
  layouts: Partial<Record<BannerPageLayoutId, BannerTemplateLayout>>
  /** Legacy metadata; data inputs define the template's actual needs. */
  supportedTargets?: readonly BannerTargetType[]
  pageLayouts: readonly BannerPageLayoutId[]
}

// Adding a template requires a folder containing manifest.json, layout.json, and optional components/*.tsx.
const manifests = import.meta.glob<Omit<BannerTemplateDefinition, 'layout'>>(
  './*/manifest.json',
  { eager: true, import: 'default' },
)
const layouts = import.meta.glob<BannerTemplateLayoutDocument | undefined>(
  './*/layout.json',
  { eager: true, import: 'default' },
)
const componentFiles = import.meta.glob<TemplateComponent>(
  './*/components/*.{ts,tsx}',
  { eager: true, import: 'default' },
)
const assetFiles = import.meta.glob<string>(
  './*/assets/**/*.{png,jpg,jpeg,webp,svg}',
  { eager: true, import: 'default', query: '?url' },
)

const documents = Object.entries(manifests)
  .flatMap(([manifestPath, module]) => {
    const layoutPath = manifestPath.replace('manifest.json', 'layout.json')
    const layout = layouts[layoutPath]
    if (!layout) return []
    const folder = manifestPath.replace('manifest.json', '')
    const componentModules = Object.fromEntries(
      Object.entries(componentFiles).flatMap(([path, component]) => {
        if (!path.startsWith(`${folder}components/`)) return []
        const name = path
          .slice(`${folder}components/`.length)
          .replace(/\.(ts|tsx)$/, '')
        return [[name, component]]
      }),
    )
    const assets = Object.fromEntries(
      Object.entries(module.assets ?? {}).flatMap(([name, relativePath]) => {
        const url = assetFiles[`${folder}${relativePath}`]
        return url ? [[name, url]] : []
      }),
    )
    return [{ ...module, layout, componentModules, assets }]
  })
  .sort((left, right) => {
    const order = { content: 0, cover: 1, product: 2 }
    if (left.role !== right.role) return order[left.role] - order[right.role]
    return left.id.localeCompare(right.id)
  })

export const BANNER_TEMPLATE_SCHEMA_VERSION = 2
export const BANNER_CANVAS = documents[0]?.canvas ?? {
  width: 1080,
  height: 1350,
  aspectRatio: '4:5',
}
export const BANNER_TEMPLATES = documents as readonly BannerTemplateDefinition[]

export const DEFAULT_BANNER_TEMPLATE_ID: BannerTemplateId =
  BANNER_TEMPLATES.find((template) => template.role === 'cover')?.id ??
  (BANNER_TEMPLATES.length > 0 ? BANNER_TEMPLATES[0].id : '')

export function getBannerTemplate(id: BannerTemplateId) {
  return BANNER_TEMPLATES.find((template) => template.id === id)
}

export function getBannerTemplateInputDefaults(
  template: BannerTemplateDefinition | undefined,
) {
  const page: Record<string, unknown> = {}
  const templateValues: Record<string, unknown> = {}
  for (const input of template?.inputs ?? []) {
    if (input.defaultValue === undefined) continue
    const source = input.source.startsWith('page.')
      ? input.source.slice('page.'.length)
      : input.source.startsWith('templateValues.')
        ? input.source.slice('templateValues.'.length)
        : undefined
    const target = input.source.startsWith('page.') ? page : templateValues
    if (source)
      writeTemplateDefault(target, source.split('.'), input.defaultValue)
  }
  return { page, templateValues }
}

function writeTemplateDefault(
  target: Record<string, unknown>,
  path: string[],
  value: unknown,
) {
  let current = target
  path.slice(0, -1).forEach((part) => {
    const nested = current[part]
    if (!nested || typeof nested !== 'object') current[part] = {}
    current = current[part] as Record<string, unknown>
  })
  const last = path.at(-1)
  if (last) current[last] = value
}

export function getDefaultBannerTemplateIdForLayout(
  layout: BannerPageLayoutId,
) {
  return (
    BANNER_TEMPLATES.find((template) => template.role === layout)?.id ??
    DEFAULT_BANNER_TEMPLATE_ID
  )
}
