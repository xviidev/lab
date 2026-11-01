import type { TemplateComponent } from '../../template-context'

const photo: TemplateComponent = ({ page, images }) => {
  const image = images[0]
  if (!image || image.width <= 0 || image.height <= 0) return []
  const width = 1080
  const height = 1350
  const zoom = Number.isFinite(page.zoom) ? Math.max(1, page.zoom) : 1
  const scale = Math.max(width / image.width, height / image.height) * zoom
  const cropWidth = width / scale
  const cropHeight = height / scale
  const offset = (value: number) => Number.isFinite(value) ? Math.min(100, Math.max(-100, value)) : 0
  return [{
    type: 'Image', x: 0, y: 0, width, height, src: image,
    crop: {
      x: (image.width - cropWidth) * (1 - offset(page.offsetX) / 100) / 2,
      y: (image.height - cropHeight) * (1 - offset(page.offsetY) / 100) / 2,
      width: cropWidth, height: cropHeight,
    },
  }]
}

export default photo
