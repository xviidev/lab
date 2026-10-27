export interface ShotOption {
  label: string
  value: string
  coverage: 'full' | 'crop' | 'detail'
  framing: string
  poseDirection: string
}

export const SHOT_OPTIONS: ShotOption[] = [
  {
    label: 'Seluruh Tubuh · Lookbook',
    value: 'full-length fashion lookbook photograph',
    coverage: 'full',
    framing:
      'Keep the complete outfit, including selected footwear and accessories, visible with space around the subject.',
    poseDirection: 'Keep the full outfit visible and the body posture natural.',
  },
  {
    label: 'Seluruh Tubuh · Katalog Depan',
    value: 'full-length front-facing fashion catalogue photograph',
    coverage: 'full',
    framing:
      'Show the model from head to toe facing the camera, keeping the complete outfit visible with space around the subject.',
    poseDirection:
      'Face the camera and keep the garment silhouette clearly readable.',
  },
  {
    label: 'Seluruh Tubuh · Sudut 3/4',
    value: 'full-length three-quarter angle fashion photograph',
    coverage: 'full',
    framing:
      'Show the model from head to toe at a three-quarter angle, keeping the complete outfit visible with space around the subject.',
    poseDirection:
      'Turn the body slightly to show garment depth without hiding key product details.',
  },
  {
    label: '3/4 Tubuh · Kepala ke Lutut',
    value: 'three-quarter body fashion photograph framed from head to knees',
    coverage: 'crop',
    framing:
      'Frame from the head to the knees. Prioritize the selected garments in this crop; footwear may remain outside the frame.',
    poseDirection:
      'Keep the upper body and garment silhouette readable within the head-to-knees crop.',
  },
  {
    label: 'Atasan · Bahu ke Pinggul',
    value:
      'upper-body fashion photograph focused on the top, framed from shoulders to hips',
    coverage: 'crop',
    framing:
      'Frame from the shoulders to the hips, with the selected top as the main subject. Show its neckline, sleeves, cut, fabric, and hem within the crop.',
    poseDirection:
      'Keep the shoulders relaxed and arms clear of the top’s key details.',
  },
  {
    label: 'Celana / Rok · Pinggang ke Ujung',
    value:
      'lower-body fashion photograph focused on trousers or skirt, framed from waist to garment hem',
    coverage: 'crop',
    framing:
      'Frame from the waist to just below the hem of the selected trousers or skirt. Keep the waistband, leg shape or skirt silhouette, fabric, and entire hem visible; the face and upper torso stay outside the frame.',
    poseDirection:
      'Use a natural stance with legs positioned to reveal the cut and drape; keep hands away from the waistband and fabric details.',
  },
  {
    label: 'Outerwear · Bahu ke Ujung',
    value:
      'fashion photograph focused on outerwear, framed from shoulders to the outerwear hem',
    coverage: 'crop',
    framing:
      'Frame from the shoulders to just below the outerwear hem, keeping the collar, sleeves, fastenings, layering, and complete outerwear silhouette visible.',
    poseDirection:
      'Keep arms natural and preserve the chosen open or closed styling of the outerwear.',
  },
  {
    label: 'Topi · Kepala dan Bahu',
    value: 'head-and-shoulders fashion photograph focused on the selected hat',
    coverage: 'crop',
    framing:
      'Frame the head and shoulders with the entire selected hat visible, including its crown and brim. Prioritize the hat’s shape, texture, and visible details; the lower body stays outside the frame.',
    poseDirection:
      'Angle the head naturally so the hat is clearly visible; keep hands away from its crown and brim.',
  },
  {
    label: 'Hijab · Kepala ke Dada',
    value: 'head-to-chest fashion photograph focused on the selected hijab',
    coverage: 'crop',
    framing:
      'Frame from the head to the chest, showing the selected hijab’s face opening, folds, drape, and fabric texture without cutting off its relevant edges.',
    poseDirection:
      'Keep the head and shoulders natural, with the hijab’s selected drape visible and hair and neck covered.',
  },
  {
    label: 'Sepatu · Betis ke Kaki',
    value:
      'footwear fashion photograph focused on the selected shoes, framed from lower calves to feet',
    coverage: 'crop',
    framing:
      'Frame the lower calves and feet, showing the complete selected footwear with space around the toes, heels, and soles. Keep the face and upper body outside the frame.',
    poseDirection:
      'Position the feet naturally to reveal the footwear profile and construction without overlap hiding either shoe.',
  },
  {
    label: 'Tas · Dipakai / Dipegang',
    value:
      'fashion accessory photograph focused on the selected bag while worn or held',
    coverage: 'crop',
    framing:
      'Crop around the selected bag and the relevant torso or hands, keeping the complete bag, straps, hardware, and wearing or carrying position visible.',
    poseDirection:
      'Follow the selected carrying instructions and keep the bag facing the camera without hands hiding its details.',
  },
  {
    label: 'Aksesori · Detail Pemakaian',
    value:
      'close-up fashion photograph focused on the selected accessory in its wearing position',
    coverage: 'detail',
    framing:
      'Use a close-up of the selected accessory in its specified wearing position, including only the relevant body area. Keep the accessory’s complete shape and visible details in focus.',
    poseDirection:
      'Keep the relevant body area still and naturally positioned; follow per-item placement instructions.',
  },
  {
    label: 'Detail Produk · Bahan / Motif',
    value:
      'macro fashion detail photograph focused on the selected product’s fabric, stitching, or pattern',
    coverage: 'detail',
    framing:
      'Use a tight detail crop of the selected product, prioritizing authentic material texture, stitching, construction, or pattern. The full model and the complete garment do not need to appear.',
    poseDirection:
      'Keep the product detail still and unobstructed, with enough depth of field for the relevant texture and construction.',
  },
]

export function getShotOption(value: string): ShotOption | undefined {
  return SHOT_OPTIONS.find((option) => option.value === value)
}
