import type { BannerPage } from '../studio-types'
import type { SceneNode, ResolvedImage } from './scene'

export type { ResolvedImage }

/** Pre-computed color palette derived from page.backgroundColor / page.highlightColor */
export interface TemplatePalette {
  background: string
  foreground: string
  muted: string
  rule: string
  accent: string
}

export type FontDescriptor = {
  family: string
  size: number
  weight: string
}

/**
 * Text measurement function injected by the renderer.
 * Template components call this instead of touching the DOM directly,
 * so the same template code can run in Node.js, Web Workers, or WASM renderers.
 */
export type MeasureTextFn = (text: string, font: FontDescriptor) => number

export interface TemplateContext {
  /** Current banner page data — fully typed, no cast needed in components */
  page: BannerPage
  /** Props passed from layout.json via the Component node */
  props: Record<string, unknown>
  /** Resolved images: index 0 = hero photo, 1+ = product/category icons */
  images: Array<ResolvedImage | undefined>
  /** Resolved logo image */
  logo: ResolvedImage
  /** Pre-computed color palette */
  palette: TemplatePalette
  /**
   * Text measurement — always use this, never call document.createElement
   * directly inside template components.
   */
  measure: MeasureTextFn
}

/** A template component is a pure function: context in, scene nodes out */
export type TemplateComponent = (ctx: TemplateContext) => SceneNode[]
