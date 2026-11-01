import type { TemplateComponent } from '../../template-context'
import type { BannerProduct } from '../../../studio-types'
import { formattedText } from '../../formatted-text'
import { lookDetail } from '../look-data'

const productDetail: TemplateComponent = ({ page, props, palette, measure }) => {
  const product = props.product as BannerProduct | undefined
  if (!product?.id) return []
  const detail = lookDetail(page, product)
  return [
    formattedText({ text: detail.name, formats: [], x: 768, y: 8, width: 260, height: 62, fontFamily: 'Bricolage Grotesque Variable', fontSize: 25, fontWeight: '700', lineHeight: 1.15, fill: palette.foreground, highlightFill: palette.accent, measure }),
    formattedText({ text: detail.note, formats: [], x: 768, y: 78, width: 260, height: 60, fontFamily: 'Outfit Variable', fontSize: 17, fontWeight: '400', lineHeight: 1.15, fill: palette.muted, highlightFill: palette.accent, measure }),
    { type: 'Rect', x: 768, y: 145, width: 16, height: 16, cornerRadius: 8, fill: detail.color, stroke: palette.rule, strokeWidth: 1 },
  ]
}

export default productDetail
