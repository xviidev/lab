/** Decode before storing; keep small originals and preserve alpha when resizing. */
export async function readLocalImage(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Gunakan foto JPG, PNG, atau WEBP.')
  if (file.size > 10 * 1024 * 1024) throw new Error('Ukuran foto maksimal 10 MB.')
  const source = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Foto tidak dapat dibaca. Pilih file lain.'))
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Foto tidak valid.'))
    reader.readAsDataURL(file)
  })
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const photo = new Image()
    photo.onload = () => resolve(photo)
    photo.onerror = () => reject(new Error('Foto tidak dapat dibuka. Pilih file lain.'))
    photo.src = source
  })
  if (!image.naturalWidth || !image.naturalHeight) throw new Error('Foto tidak valid.')
  const scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight))
  if (scale === 1) return source
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Foto tidak dapat diproses pada perangkat ini.')
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  // PNG is lossless and alpha-safe for both PNG and WebP inputs. JPEG inputs are opaque.
  return canvas.toDataURL(file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png', 0.9)
}
