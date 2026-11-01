/** Center a complete source image within a product-photo slot without distortion. */
export function containImageBounds(slot: { x: number; y: number; width: number; height: number }, image: { width: number; height: number }) {
  if (image.width <= 0 || image.height <= 0) return { ...slot, width: 0, height: 0 }
  const scale = Math.min(slot.width / image.width, slot.height / image.height)
  const width = image.width * scale, height = image.height * scale
  return { x: slot.x + (slot.width - width) / 2, y: slot.y + (slot.height - height) / 2, width, height }
}
