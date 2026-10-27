import type { FontDescriptor, MeasureTextFn } from './template-context'

/**
 * Singleton Canvas 2D context for text measurement.
 * Created once on first use and reused across all template renders —
 * eliminates the repeated document.createElement('canvas') calls that
 * previously happened on every render cycle.
 */
let _ctx: CanvasRenderingContext2D | null = null

function getMeasureContext(): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null
  if (!_ctx) _ctx = document.createElement('canvas').getContext('2d')
  return _ctx
}

/**
 * DOM Canvas 2D text measurement.
 * Used by KonvaRenderer and Canvas2DRenderer.
 * Inject a different implementation for Skia WASM or Node.js (node-canvas).
 */
export const domMeasureText: MeasureTextFn = (
  text: string,
  { family, size, weight }: FontDescriptor,
): number => {
  const ctx = getMeasureContext()
  if (!ctx) {
    // SSR / Worker fallback — rough proportional estimate
    return text.length * size * 0.55
  }
  ctx.font = `${weight} ${size}px "${family}"`
  return ctx.measureText(text).width
}
