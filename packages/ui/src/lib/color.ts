/** Six-digit HEX is the durable color format used by editor documents. */
export function normalizeHex(value: string): string | null {
  const hex = value.trim().replace(/^#/, '')
  if (/^[\da-f]{3}$/i.test(hex)) return '#' + Array.from(hex, c => c + c).join('').toLowerCase()
  return /^[\da-f]{6}$/i.test(hex) ? '#' + hex.toLowerCase() : null
}
