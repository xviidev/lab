import { parseGarmentJson } from '../mix-match/outfit-config'

export interface AttributePromptInput {
  productName: string
  sourceName: string
  description: string
  hasImage: boolean
  referenceCount?: number
}

export const MAX_ATTRIBUTE_JSON_LENGTH = 50000

const OUTPUT_STRUCTURE = {
  schema_version: '1.0',
  product_type: null,
  product_identity: {
    name: null,
    brand: null,
    model_code: null,
    variant_name: null,
  },
  visual_attributes: {
    colors_by_part: [],
    pattern: {
      type: null,
      motif: null,
      placement: null,
      scale: null,
      repeat_direction: null,
    },
    silhouette: {
      shape: null,
      apparent_fit: null,
      relative_length: null,
      proportions: null,
    },
    material_appearance: {
      texture: null,
      surface: null,
      apparent_weight: null,
      drape: null,
      sheen: null,
      opacity: null,
    },
    construction: {
      panels: [],
      seams: [],
      stitching: [],
      closures: [],
      pockets: [],
      hems: [],
      edges: [],
      lining_visibility: null,
    },
    trims_and_hardware: [],
    logos_and_graphics: [],
  },
  category_specific_attributes: {},
  specifications: {
    material_composition: null,
    dimensions: [],
    size_chart: [],
    care_instructions: [],
    stated_features: [],
    available_variants: [],
    included_items: [],
  },
  distinctive_details: [],
  preserve_details: [],
}

export function generateAttributeJsonPrompt(
  input: AttributePromptInput,
): string {
  if (!input.hasImage && !input.description.trim())
    throw new Error('Pilih foto atau isi deskripsi produk terlebih dahulu.')

  const sourceData = JSON.stringify(
    {
      product_name: input.productName.trim() || null,
      brand_or_seller: input.sourceName.trim() || null,
      raw_description: input.description.trim() || null,
    },
    null,
    2,
  )

  return [
    'You are an expert product cataloger. Your goal is to produce a definitive, standalone JSON specification representing the actual physical product. The resulting JSON will be stored as the canonical product profile and reused across different generative pipelines without requiring the original reference files.',
    'OBJECT-FIRST PRINCIPLE (CRITICAL):\n- Describe the product itself as a tangible, real-world object — NOT the photo, NOT the camera view, and NOT the listing text.\n- Never refer to "panel #1", "the image", "the photo", "the camera", "lighting", "model", "background", or "the description" anywhere inside the JSON values.\n- All references (photos, angles, close-ups, listing text) are temporary discovery materials used solely to discern the product’s true characteristics. Once synthesized, the output must read purely as inherent product attributes.',
    input.hasImage
      ? `VISUAL REFERENCE GUIDELINES:\nThe user has attached visual references (${input.referenceCount ?? 1} photo/view(s)). Use them to accurately determine physical visual properties: true colors, material textures, seam lines, cuts, closures, hardware, and design details. If multiple views or close-ups are provided, synthesize them into one cohesive understanding of the single product. Ignore studio lighting, background props, model body parts, watermark artifacts, or sheet numbers.`
      : 'No visual reference is provided. Formulate the attributes solely from the provided text and product specifications.',
    'SPECIFICATION & RESTRAINT RULES:\n1. Consolidate facts into clean, descriptive English values. Retain exact brand names, codes, fabric compositions, and dimensional units if known.\n2. Do not hallucinate hidden technical specs (e.g. do not guess exact fabric percentages like "95% cotton" unless mentioned in the raw description or clearly visible on a care label).\n3. If an attribute cannot be determined from any available reference, set scalar values to null or lists to [].\n4. Distinguish the primary product from other items or styling accessories: focus exclusively on the single product being cataloged.',
    'DETAIL CHECKLIST:\n- Colors by physical part, color blocking, contrast panels, and trim colors.\n- Pattern type, motif, placement, relative scale, spacing, and direction.\n- Overall shape, silhouette, cut, relative length, proportions, and structural volume.\n- Visible texture, weave or knit type, surface finish, drape, sheen, and fabric behavior.\n- Panels, seam placement, stitching, fastenings, buttons, zippers, pockets, hems, cuffs, edging, bindings, pleats, gathers, slits, vents, and lining.\n- Trims, hardware, embroidery, graphics, badges, and branding elements.\n- Distinctive design features and key details that must be preserved when recreating or showcasing this product.',
    'CATEGORY-SPECIFIC DETAIL:\nUse category_specific_attributes for relevant product attributes with descriptive keys.\n- Tops, dresses, and outerwear: neckline, collar type and shape, shoulder construction, sleeve length and shape, armholes, cuffs, bodice, waist shaping, skirt shape, hem, closures, pleats, gathers, slits.\n- Trousers and skirts: waistband, rise, fly or closure, belt loops, darts, pleats, pockets, leg or skirt shape, inseam/outseam details, cuffs, hem.\n- Hats & Headwear: crown shape and height, panels, brim shape and width, stitching, eyelets, adjustment mechanism.\n- Hijabs and scarves: edge finish, drape, pattern borders, texture, opacity.\n- Bags: body shape, structure, compartments, handle and strap configuration, attachment points, zippers, buckles, hardware finish, panel construction.\n- Footwear: toe shape, upper panels, vamp, tongue, lacing, closure, collar, heel, sole profile, tread, hardware.\n- Jewelry & Accessories: geometric shape, materials/finish appearance, fastenings, frame/lens shape, stones/decorations.\n- Other categories: populate with relevant, descriptive physical attributes.',
    `OUTPUT STRUCTURE:\n${JSON.stringify(OUTPUT_STRUCTURE, null, 2)}\nPopulate supported details according to the schema above. Do not output markdown codeblocks, notes, or explanations outside the JSON object.`,
    `REFERENCE MATERIALS:\n${sourceData}`,
  ].join('\n\n')
}

export function formatAttributeJson(text: string): string {
  if (text.length > MAX_ATTRIBUTE_JSON_LENGTH)
    throw new Error(
      'Atribut JSON terlalu panjang. Gunakan maksimal 50.000 karakter.',
    )
  const value = parseGarmentJson(text)
  if (!value) throw new Error('Tempel hasil Atribut JSON terlebih dahulu.')
  return JSON.stringify(value, null, 2)
}
