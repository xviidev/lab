import { normalizeHex } from '@evetry/ui/lib/color'
import type { BannerPage, BannerProduct } from '../../studio-types'

export function lookDetail(page: BannerPage, product: BannerProduct) {
  const details = page.templateValues?.lookDetails as Record<string, { name?: string; note?: string; color?: string }> | undefined
  const edited = details?.[product.id]
  return {
    name: edited?.name ?? product.name,
    note: edited?.note ?? product.categoryName ?? '',
    color: normalizeHex(String(edited?.color ?? page.highlightColor)) ?? '#788366',
  }
}
