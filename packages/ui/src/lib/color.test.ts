import { expect, it } from 'vitest'
import { normalizeHex } from './color'

it('normalizes valid HEX colors and rejects incomplete or unsupported values', () => {
  expect(normalizeHex(' #AbC ')).toBe('#aabbcc')
  expect(normalizeHex('F5B33D')).toBe('#f5b33d')
  for (const value of ['', '#', '#12', '#12345', '#1234567', 'transparent', 'red', '#gggggg']) expect(normalizeHex(value)).toBeNull()
})
