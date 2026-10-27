/**
 * Engine-agnostic scene description.
 * Template components return SceneNode[]; the renderer turns them into pixels.
 * No renderer-specific imports belong here.
 */

/** A loaded image — either a browser HTMLImageElement or an OffscreenCanvas ImageBitmap */
export type ResolvedImage = HTMLImageElement | ImageBitmap

/** Rectangular crop region in source-image pixels */
export type SceneCrop = {
  x: number
  y: number
  width: number
  height: number
}

/**
 * A single pre-positioned text span.
 * Rich text layout is computed by the template (using ctx.measure) so the
 * renderer can draw each span without needing to do any text measurement itself.
 */
export type SceneSpan = {
  text: string
  x: number
  y: number
  fontSize: number
  fontFamily: string
  fontWeight: string
  fill: string
}

export type SceneNode =
  | {
      type: 'Rect'
      id?: string
      x: number
      y: number
      width: number
      height: number
      fill?: string
      stroke?: string
      strokeWidth?: number
      opacity?: number
      cornerRadius?: number
    }
  | {
      type: 'Line'
      id?: string
      x: number
      y: number
      /** Flat [x0,y0, x1,y1, …] coordinates relative to (x,y) */
      points: number[]
      stroke: string
      strokeWidth: number
      opacity?: number
      lineCap?: 'butt' | 'round' | 'square'
      lineJoin?: 'round' | 'miter' | 'bevel'
      dash?: number[]
    }
  | {
      type: 'Text'
      id?: string
      x: number
      y: number
      width?: number
      height?: number
      text: string
      fontSize: number
      fontFamily: string
      fontWeight?: string
      fill: string
      lineHeight?: number
      align?: 'left' | 'center' | 'right'
      ellipsis?: boolean
      wrap?: 'word' | 'none' | 'char'
    }
  | {
      /**
       * Pre-laid-out rich text.
       * The template component has already done all word-wrap and span positioning
       * using ctx.measure, so the renderer just draws each span at its absolute coords.
       */
      type: 'RichText'
      id?: string
      spans: SceneSpan[]
    }
  | {
      type: 'Image'
      id?: string
      x: number
      y: number
      width: number
      height: number
      /** Already-loaded pixel data — never a URL string */
      src: ResolvedImage
      crop?: SceneCrop
      opacity?: number
    }
  | {
      type: 'Group'
      id?: string
      x?: number
      y?: number
      rotation?: number
      opacity?: number
      children: SceneNode[]
    }

export interface SceneLayer {
  id: string
  visible?: boolean
  nodes: SceneNode[]
}

export interface SceneDescription {
  width: number
  height: number
  layers: SceneLayer[]
}
