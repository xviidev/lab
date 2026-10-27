import type { CuratedCategory } from '@/types'
import type {
  FashionSlotType,
  ModelPersona,
  PromptMagicSettings,
  SlotState,
} from '../types'

export type OutfitType = 'separates' | 'dress'
export const SLOT_LABELS = {
  top: 'Atasan',
  bottom: 'Bawahan',
  dress: 'Terusan',
  shoes: 'Sepatu',
  outerwear: 'Outerwear',
  accessory: 'Aksesori',
  hijab: 'Hijab',
}

export function parseGarmentJson(text: string): Record<string, unknown> | null {
  if (!text.trim()) return null
  const value: unknown = JSON.parse(text)
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    throw new Error('Atribut JSON harus berupa objek.')
  return value as Record<string, unknown>
}

export const DEFAULT_MODEL: ModelPersona = {
  imageUrl: '/models/wanita.png',
  sourceType: 'preset',
  name: 'Model Wanita',
  gender: 'female',
  ethnicity: 'Indonesian / Southeast Asian',
  styleVibe: 'natural posture and expression',
}

export const DEFAULT_SETTINGS: PromptMagicSettings = {
  engine: 'universal',
  setting:
    'minimalist stone architecture studio with warm neutral tones and subtle shadows',
  pose: 'relaxed full-body editorial pose, standing upright with natural weight shift and hands lightly poised',
  lighting:
    'soft diffused cinematic studio lighting, flattering even light on clothing textiles',
  shotType: 'full-length fashion lookbook photograph',
  aspectRatio: '3:4',
  customNote: '',
  modelPersona: DEFAULT_MODEL,
}

export function createOutfitSlots(type: OutfitType = 'separates'): SlotState[] {
  const base: SlotState[] =
    type === 'dress'
      ? [{ slotId: 'dress', slotLabel: 'Terusan', product: null }]
      : [
          { slotId: 'top', slotLabel: 'Atasan', product: null },
          { slotId: 'bottom', slotLabel: 'Bawahan', product: null },
        ]
  return [
    ...base,
    ...(['shoes', 'outerwear', 'accessory'] as const).map((slotId) => ({
      slotId,
      slotLabel: {
        shoes: 'Sepatu',
        outerwear: 'Outerwear',
        accessory: 'Aksesori',
      }[slotId],
      product: null,
    })),
  ]
}

const CATEGORY_HINTS: Partial<Record<FashionSlotType, string[]>> = {
  top: ['atasan', 'top', 'shirt', 'kemeja', 'kaos', 'blouse', 'blus', 'tunik'],
  bottom: ['bawahan', 'bottom', 'pants', 'celana', 'skirt', 'rok'],
  dress: ['dress', 'dresses', 'terusan', 'gamis', 'jumpsuit'],
  shoes: ['sepatu', 'shoe', 'sneaker', 'sandal', 'heels', 'footwear'],
  outerwear: [
    'outer',
    'outerwear',
    'jacket',
    'jaket',
    'blazer',
    'cardigan',
    'kardigan',
  ],
  accessory: [
    'aksesori',
    'aksesoris',
    'accessory',
    'accessories',
    'tas',
    'bag',
    'topi',
    'hat',
    'kacamata',
    'jewelry',
  ],
  hijab: ['hijab', 'jilbab', 'kerudung', 'pashmina'],
}

export function getPreferredCategoryIds(
  slotId: FashionSlotType,
  categories: CuratedCategory[],
): string[] {
  const hints = CATEGORY_HINTS[slotId] ?? []
  const matched = new Set(
    categories
      .filter((category) => {
        const words = `${category.name} ${category.slug}`
          .toLowerCase()
          .split(/[^a-z0-9]+/)
        return hints.some((hint) =>
          words.some((word) => word === hint || word === `${hint}s`),
        )
      })
      .map((category) => category.id),
  )
  let previousSize = -1
  while (previousSize !== matched.size) {
    previousSize = matched.size
    for (const category of categories) {
      if (category.parentId && matched.has(category.parentId))
        matched.add(category.id)
    }
  }
  return [...matched]
}

export function validateOutfit(
  slots: SlotState[],
  model: ModelPersona,
): string[] {
  const errors: string[] = []
  const selected = slots.filter((slot) => slot.product)
  if (!selected.length) errors.push('Pilih setidaknya satu produk referensi.')
  for (const slot of selected) {
    try {
      parseGarmentJson(slot.garmentJson ?? '')
    } catch {
      errors.push(
        `Atribut JSON pada slot ${slot.slotLabel} belum valid. Gunakan objek JSON atau kosongkan kolom tersebut.`,
      )
    }
  }
  if (selected.some((slot) => !slot.product!.imageUrl.trim()))
    errors.push('Setiap produk perlu gambar referensi.')
  if (!model.imageUrl?.trim())
    errors.push('Pilih atau unggah foto model referensi.')
  if (slots.length > 12)
    errors.push('Gunakan maksimal 12 slot agar gambar referensi tetap terbaca.')
  return errors
}

export const STYLING_OPTIONS: Partial<
  Record<FashionSlotType, { label: string; value: string }[]>
> = {
  top: [
    { label: 'Dibiarkan keluar', value: 'Wear the top untucked.' },
    {
      label: 'Dimasukkan ke bawahan',
      value: 'Tuck the top into the bottom garment.',
    },
  ],
  outerwear: [
    {
      label: 'Terbuka',
      value:
        'Wear the outerwear open, showing the selected top or dress underneath.',
    },
    {
      label: 'Tertutup',
      value: 'Wear the outerwear closed using its existing fastening.',
    },
  ],
  accessory: [
    { label: 'Tas di bahu', value: 'Carry the bag on one shoulder.' },
    { label: 'Tas di tangan', value: 'Hold the bag naturally in one hand.' },
    {
      label: 'Tas selempang',
      value: 'Wear the bag crossbody using its existing strap.',
    },
  ],
  hijab: [
    {
      label: 'Menutup dada',
      value:
        'Wear the hijab draped over the chest, covering the hair and neck.',
    },
    {
      label: 'Rapi di bahu',
      value:
        'Wear the hijab neatly draped at the shoulders, covering the hair and neck.',
    },
  ],
}
