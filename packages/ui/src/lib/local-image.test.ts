import { afterEach, expect, it, vi } from 'vitest'
import { readLocalImage } from './local-image'

afterEach(() => vi.unstubAllGlobals())

function environment(type: string, width: number, height: number, broken = false) {
  const source = `data:${type};base64,c291cmNl`
  class Reader {
    result = source
    onload: (() => void) | null = null
    readAsDataURL() { queueMicrotask(() => this.onload?.()) }
  }
  class Photo {
    naturalWidth = width
    naturalHeight = height
    onload: (() => void) | null = null
    onerror: (() => void) | null = null
    set src(_value: string) { queueMicrotask(() => broken ? this.onerror?.() : this.onload?.()) }
  }
  const context = { drawImage: vi.fn(), fillRect: vi.fn() }
  const canvas = { width: 0, height: 0, getContext: () => context, toDataURL: vi.fn((mime: string) => `data:${mime};base64,cmVzaXplZA==`) }
  const createElement = vi.fn(() => canvas)
  vi.stubGlobal('FileReader', Reader)
  vi.stubGlobal('Image', Photo)
  vi.stubGlobal('document', { createElement })
  return { source, canvas, context, createElement }
}

it.each(['image/png', 'image/webp', 'image/jpeg'])('keeps a validated small %s original byte-for-byte', async type => {
  const env = environment(type, 800, 1200)
  expect(await readLocalImage(new File(['source'], 'photo', { type }))).toBe(env.source)
  expect(env.createElement).not.toHaveBeenCalled()
})

it.each(['image/png', 'image/webp'])('resizes large %s without a background fill and encodes lossless alpha-safe PNG', async type => {
  const env = environment(type, 3200, 1600)
  expect(await readLocalImage(new File(['source'], 'photo', { type }))).toMatch(/^data:image\/png/)
  expect([env.canvas.width, env.canvas.height]).toEqual([1600, 800])
  expect(env.context.fillRect).not.toHaveBeenCalled()
  expect(env.context.drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, 1600, 800)
  expect(env.canvas.toDataURL).toHaveBeenCalledWith('image/png', 0.9)
})

it('retains JPEG encoding for a resized opaque JPEG and rejects invalid files', async () => {
  const env = environment('image/jpeg', 1200, 2400)
  await readLocalImage(new File(['source'], 'photo.jpg', { type: 'image/jpeg' }))
  expect([env.canvas.width, env.canvas.height]).toEqual([800, 1600])
  expect(env.canvas.toDataURL).toHaveBeenCalledWith('image/jpeg', 0.9)
  await expect(readLocalImage(new File(['source'], 'photo.gif', { type: 'image/gif' }))).rejects.toThrow('JPG, PNG, atau WEBP')
  await expect(readLocalImage({ type: 'image/png', size: 11 * 1024 * 1024 } as File)).rejects.toThrow('10 MB')
  environment('image/png', 100, 100, true)
  await expect(readLocalImage(new File(['bad'], 'photo.png', { type: 'image/png' }))).rejects.toThrow('tidak dapat dibuka')
})
