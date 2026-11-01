import { z } from "zod";
export const PRESENTATION_DATA_VERSION = 7;

export const PRODUCT_TYPE_IDS = [
  "auto",
  "top",
  "bottom",
  "outerwear",
  "dress",
  "shoes",
  "bag",
  "hijab",
  "headwear",
  "accessory",
  "phone_case",
  "powerbank",
  "charger",
  "cable",
  "phone",
  "audio",
  "wearable",
  "computer",
  "camera",
  "electronics",
  "tumbler",
  "kitchenware",
  "furniture",
  "home",
  "skincare",
  "cosmetics",
  "fragrance",
  "food",
  "packaging",
  "toy",
  "tools",
  "sport",
  "stationery",
  "laptop",
  "monitor",
  "keyboard",
  "mouse",
  "headphones",
  "earbuds",
  "speaker",
  "microphone",
  "lens",
  "book",
  "pen",
  "plate",
  "cutlery",
  "storage_container",
  "small_appliance",
  "other",
] as const;
export type ProductType = (typeof PRODUCT_TYPE_IDS)[number];
export type SparkProductCategory = Exclude<ProductType, "auto">;
type Family =
  | "clothing"
  | "accessory"
  | "device"
  | "container"
  | "beauty"
  | "food"
  | "object";
interface ProductTypeDefinition {
  id: ProductType;
  label: string;
  family: Family;
  keywords: RegExp;
  details: string[];
}
const type = (
  id: ProductType,
  label: string,
  family: Family,
  keywords: RegExp,
  details: string[] = [],
): ProductTypeDefinition => ({ id, label, family, keywords, details });

// Specific accessories precede their parent devices so a phone case cannot become a phone.
export const PRODUCT_TYPE_DEFINITIONS: readonly ProductTypeDefinition[] = [
  type("auto", "Otomatis dari Produk", "object", /$^/),
  type(
    "phone_case",
    "Case / pelindung HP",
    "accessory",
    /\bphone[ _-]?case\b|(?:\bcase\b|casing|pelindung).*(?:\bhp\b|iphone|samsung|ponsel|smartphone)|(?:\bhp\b|iphone|ponsel).*\bcase\b/i,
    ["camera_cutout", "button_cutout", "edges", "interior", "ports"],
  ),
  type(
    "powerbank",
    "Powerbank",
    "device",
    /power.?bank|baterai portabel|portable battery/i,
    ["ports", "buttons", "indicator", "display", "connectors"],
  ),
  type(
    "charger",
    "Charger / adaptor",
    "device",
    /charger|adaptor|adapter|pengisi daya/i,
    ["ports", "plug", "connectors", "rating_label"],
  ),
  type(
    "cable",
    "Kabel / konektor",
    "device",
    /kabel|cable|connector|konektor/i,
    ["connectors", "cable_length", "texture"],
  ),
  type("laptop", "Laptop", "device", /laptop|notebook[ _-]?computer/i, [
    "display",
    "keys",
    "ports",
    "hinge",
    "controls",
  ]),
  type("monitor", "Monitor / TV", "device", /monitor|televisi|\btv\b/i, [
    "display",
    "ports",
    "controls",
    "mount",
  ]),
  type("keyboard", "Keyboard", "device", /keyboard|papan ketik/i, [
    "keys",
    "ports",
    "controls",
    "texture",
  ]),
  type("mouse", "Mouse", "device", /\bmouse\b|tetikus/i, [
    "buttons",
    "controls",
    "sensors",
    "texture",
  ]),
  type("headphones", "Headphone / headset", "device", /headphone|headset/i, [
    "earpads",
    "controls",
    "ports",
    "mesh",
  ]),
  type("earbuds", "Earbud / earphone", "device", /earbud|earphone|\btws\b/i, [
    "charging_case",
    "controls",
    "ports",
    "mesh",
  ]),
  type("speaker", "Speaker", "device", /speaker|pengeras suara|subwoofer/i, [
    "mesh",
    "controls",
    "ports",
    "base",
  ]),
  type("microphone", "Mikrofon", "device", /mikrofon|microphone/i, [
    "mesh",
    "controls",
    "ports",
    "mount",
  ]),
  type("lens", "Lensa kamera", "device", /lensa|\blens\b/i, [
    "camera_lens",
    "mount",
    "controls",
    "cap",
  ]),
  type(
    "book",
    "Buku / notebook",
    "object",
    /\bbook\b|buku|\bnotebook\b|jurnal/i,
    ["cover", "pages", "texture", "edges"],
  ),
  type(
    "pen",
    "Pulpen / pensil",
    "object",
    /pulpen|pensil|pencil|\bpen\b|spidol|marker/i,
    ["tip", "cap", "texture", "edges"],
  ),
  type(
    "plate",
    "Piring / mangkuk",
    "container",
    /piring|mangkuk|\bplate\b|\bbowl\b/i,
    ["base", "interior", "edges", "texture"],
  ),
  type(
    "cutlery",
    "Sendok / garpu / pisau",
    "object",
    /sendok|garpu|pisau|spoon|fork|knife/i,
    ["handle", "edges", "texture"],
  ),
  type(
    "storage_container",
    "Wadah penyimpanan",
    "container",
    /wadah|food[ _-]?container|lunch[ _-]?box|kotak makan|toples|storage[ _-]?container/i,
    ["lid", "seal", "interior", "base"],
  ),
  type(
    "small_appliance",
    "Peralatan listrik rumah",
    "device",
    /blender|mixer|toaster|vacuum|hairdryer|hair dryer|mesin kopi|coffee machine|rice cooker|air fryer/i,
    ["controls", "ports", "rating_label", "handle"],
  ),
  type(
    "tumbler",
    "Tumbler / botol / gelas",
    "container",
    /tumbler|botol|bottle|mug|gelas|thermos|termos|cup\b/i,
    ["lid", "spout", "handle", "base", "interior", "capacity_mark"],
  ),
  type(
    "audio",
    "Audio / headphone / speaker",
    "device",
    /headphone|headset|earbud|earphone|speaker|mikrofon|microphone/i,
    ["controls", "ports", "mesh", "earpads", "charging_case"],
  ),
  type(
    "wearable",
    "Jam / smartwatch",
    "device",
    /smartwatch|watch\b|jam tangan|fitness band/i,
    ["display", "strap", "clasp", "sensors", "controls"],
  ),
  type(
    "phone",
    "Ponsel / tablet",
    "device",
    /smartphone|ponsel|iphone|handphone|tablet|\bhp\b/i,
    ["display", "camera_lens", "ports", "buttons", "edges"],
  ),
  type(
    "computer",
    "Komputer / periferal",
    "device",
    /laptop|komputer|computer|keyboard|mouse|monitor|printer/i,
    ["display", "keys", "ports", "controls", "hinge"],
  ),
  type("camera", "Kamera / lensa", "device", /kamera|camera|lensa|lens\b/i, [
    "camera_lens",
    "display",
    "controls",
    "mount",
    "ports",
  ]),
  type(
    "electronics",
    "Elektronik lainnya",
    "device",
    /elektronik|electronic|gadget|device|perangkat|\bssd\b|hard.?disk|flash.?drive/i,
    ["controls", "ports", "display", "rating_label"],
  ),
  type(
    "hijab",
    "Hijab / syal",
    "clothing",
    /hijab|jilbab|kerudung|pashmina|scarf/i,
    ["hem", "folds"],
  ),
  type(
    "outerwear",
    "Outerwear / jaket",
    "clothing",
    /jacket|jaket|outer|blazer|cardigan|kardigan/i,
    ["collar", "sleeves", "cuffs", "hem", "pockets", "fastenings"],
  ),
  type(
    "dress",
    "Terusan / dress",
    "clothing",
    /dress|terusan|gamis|jumpsuit/i,
    ["neckline", "sleeves", "hem", "fastenings"],
  ),
  type(
    "bottom",
    "Celana / rok",
    "clothing",
    /celana|pants|trousers|jeans|skirt|\brok\b/i,
    ["waistband", "pockets", "legs", "hem", "fastenings"],
  ),
  type(
    "shoes",
    "Sepatu / sandal",
    "accessory",
    /sepatu|sandal|shoe|sneaker|heels|footwear/i,
    ["sole", "straps", "fastenings"],
  ),
  type("bag", "Tas", "accessory", /\btas\b|bag\b|backpack/i, [
    "straps",
    "pockets",
    "fastenings",
    "interior",
  ]),
  type("headwear", "Topi", "accessory", /topi|\bhat\b|\bcap\b/i, [
    "brim",
    "fastenings",
  ]),
  type(
    "top",
    "Atasan",
    "clothing",
    /atasan|kemeja|baju|kaos|shirt|blouse|blus|tunik|sweater|hoodie/i,
    ["neckline", "collar", "sleeves", "cuffs", "hem", "pockets", "fastenings"],
  ),
  type(
    "accessory",
    "Aksesori / perhiasan",
    "accessory",
    /aksesori|aksesoris|accessor|jewelry|cincin|kalung|gelang|kacamata/i,
    ["clasp", "fastenings", "edges"],
  ),
  type(
    "skincare",
    "Perawatan kulit",
    "beauty",
    /skincare|serum|pelembap|sunscreen|cleanser|sabun|lotion/i,
    ["label", "pump", "cap", "nozzle", "texture"],
  ),
  type(
    "cosmetics",
    "Kosmetik",
    "beauty",
    /kosmetik|cosmetic|lipstick|lipstik|makeup|foundation|mascara/i,
    ["label", "applicator", "cap", "texture"],
  ),
  type(
    "fragrance",
    "Parfum / wewangian",
    "beauty",
    /parfum|perfume|fragrance|cologne/i,
    ["label", "cap", "nozzle", "bottle_shape"],
  ),
  type(
    "food",
    "Makanan / minuman",
    "food",
    /makanan|minuman|food|snack|kopi|coffee|teh\b|cokelat|biskuit/i,
    ["label", "ingredients_label", "serving", "texture", "packaging"],
  ),
  type(
    "kitchenware",
    "Peralatan dapur",
    "container",
    /dapur|kitchen|panci|wajan|pan\b|piring|plate|sendok|spoon/i,
    ["handle", "lid", "base", "interior"],
  ),
  type(
    "furniture",
    "Furnitur",
    "object",
    /furnitur|furniture|kursi|\bchair\b|meja|\btable\b|sofa|\brak\b|shelf|\bbookcase\b/i,
    ["legs", "joints", "surface", "edges"],
  ),
  type(
    "home",
    "Perlengkapan rumah",
    "object",
    /rumah|home|lampu|lamp\b|dekorasi|vase|vas\b/i,
    ["base", "surface", "controls"],
  ),
  type(
    "packaging",
    "Kemasan",
    "object",
    /kemasan|packaging|kotak|box\b|pouch/i,
    ["label", "seal", "interior", "edges"],
  ),
  type(
    "toy",
    "Mainan / koleksi",
    "object",
    /mainan|toy\b|figure|boneka|puzzle/i,
    ["joints", "surface", "packaging"],
  ),
  type(
    "tools",
    "Perkakas",
    "object",
    /perkakas|tools?\b|obeng|bor\b|drill|hammer/i,
    ["handle", "controls", "connectors", "rating_label"],
  ),
  type(
    "sport",
    "Peralatan olahraga",
    "object",
    /olahraga|sport|fitness|dumbbell|yoga|racket|raket|bola/i,
    ["handle", "surface", "seams"],
  ),
  type(
    "stationery",
    "Alat tulis / buku",
    "object",
    /alat tulis|stationery|buku|notebook|pensil|pencil|pulpen|pen\b/i,
    ["cover", "pages", "tip", "texture"],
  ),
  type("other", "Produk lainnya", "object", /$^/),
];
export const PRODUCT_TYPES = PRODUCT_TYPE_DEFINITIONS.map((item) => ({
  value: item.id,
  label: item.label,
}));
export const SPARK_PRODUCT_CATEGORIES = PRODUCT_TYPES.filter(
  (option) => option.value !== "auto",
);

export interface PresentationProduct {
  sparkCategory?: SparkProductCategory;
  id: string;
  name: string;
  categoryName?: string | null;
  categorySlug?: string | null;
}
export function productDirectionType(
  product: PresentationProduct,
  override: ProductType = "auto",
): Exclude<ProductType, "auto"> {
  if (product.sparkCategory) return product.sparkCategory;
  if (override !== "auto") return override;
  const terms = `${product.categoryName ?? ""} ${product.categorySlug ?? ""} ${product.name}`;
  return (
    (PRODUCT_TYPE_DEFINITIONS.find(
      (item) => item.id !== "auto" && item.keywords.test(terms),
    )?.id as Exclude<ProductType, "auto">) ?? "other"
  );
}
export function sparkCategoryName(product: PresentationProduct) {
  return productTypeDefinition(productDirectionType(product)).label;
}

export function availableSparkCategories(
  products: readonly PresentationProduct[],
) {
  const used = new Set(
    products.map((product) => productDirectionType(product)),
  );
  return SPARK_PRODUCT_CATEGORIES.filter((option) =>
    used.has(option.value as SparkProductCategory),
  ).map((option, sortOrder) => ({
    id: option.value,
    name: option.label,
    slug: option.value,
    sortOrder,
  }));
}

export function productTypeDefinition(id: Exclude<ProductType, "auto">) {
  return PRODUCT_TYPE_DEFINITIONS.find((item) => item.id === id)!;
}

export const PRESENTATION_IDS = [
  "as_reference",
  "worn",
  "flat_lay",
  "hanger",
  "standalone",
  "held",
  "upright",
  "lying",
  "pedestal",
  "mounted",
  "installed",
  "in_use",
  "open_layout",
  "packaged",
  "dress_form",
  "lower_body_form",
  "head_form",
  "foot_form",
  "accessory_form",
  "folded",
  "rolled",
  "draped",
  "suspended",
  "wall_mounted",
  "leaning",
  "screen_open",
  "screen_closed",
  "book_open",
  "book_closed",
  "case_interior",
  "pair_display",
  "set_layout",
  "swatch",
  "plated",
] as const;
const display = (
  value: (typeof PRESENTATION_IDS)[number],
  label: string,
  instruction: string,
) => ({ value, label, instruction });
export const PRESENTATION_DEFINITIONS = [
  display(
    "as_reference",
    "Ikuti referensi",
    "Preserve the source product arrangement.",
  ),
  display(
    "worn",
    "Dipakai",
    "Wear the product naturally only when a person reference is supplied.",
  ),
  display(
    "flat_lay",
    "Flat lay",
    "Arrange the complete product on a flat surface for a top-down photograph.",
  ),
  display(
    "hanger",
    "Digantung",
    "Use a minimal hanger appropriate to the garment without hiding construction.",
  ),
  display(
    "standalone",
    "Mandiri",
    "Show the complete product by itself with no person, mannequin or body parts.",
  ),
  display(
    "held",
    "Dipegang",
    "Hold the product naturally with realistic scale and unobstructed visible details, only when a person/hand reference is supplied.",
  ),
  display(
    "upright",
    "Berdiri",
    "Stand the product on its actual base; use only a physically stable source-supported orientation.",
  ),
  display(
    "lying",
    "Mendatar",
    "Lay the complete product on a stable surface without distortion.",
  ),
  display(
    "pedestal",
    "Pedestal",
    "Place the product on a plain, proportionate pedestal without extra merchandise.",
  ),
  display(
    "mounted",
    "Pada dudukan",
    "Use only the mounting system actually shown or documented; do not invent a stand or attachment.",
  ),
  display(
    "installed",
    "Dipasang",
    "Show the product fitted to its compatible source-supported device. Do not invent compatibility or a different device design.",
  ),
  display(
    "in_use",
    "Digunakan",
    "Demonstrate a source-supported use at realistic scale; show no unsupported performance claims or invented features.",
  ),
  display(
    "open_layout",
    "Komponen terpisah",
    "Show only source-visible detachable parts in an orderly layout. Do not disassemble sealed products or fabricate hidden internals.",
  ),
  display(
    "folded",
    "Dilipat",
    "Fold the original textile deliberately into a neat retail display, keeping its identifying construction and source pattern visible. Do not invent hidden prints; show only source-supported folded surfaces.",
  ),
  display(
    "rolled",
    "Digulung",
    "Roll the actual flexible textile naturally without changing its thickness, dimensions or material. Keep an identifiable source detail visible.",
  ),
  display(
    "draped",
    "Disampirkan",
    "Drape the source textile over a neutral surface with physically natural folds. Preserve original length, edges and pattern; do not simulate a hidden wearer.",
  ),
  display(
    "suspended",
    "Digantung",
    "Suspend the original product using its actual loop, strap or a discreet neutral support. Preserve gravity, attachment points and construction; do not invent mounting hardware.",
  ),
  display(
    "wall_mounted",
    "Di dinding",
    "Show the actual product mounted on a wall only if its mounting method is established by reference evidence. Do not invent brackets, drill holes or load-bearing features.",
  ),
  display(
    "leaning",
    "Bersandar",
    "Rest the product at a natural slight angle on a stable neutral surface or against a discreet support. Preserve thickness, balance and realistic contact shadows; do not pretend it stands unsupported.",
  ),
  display(
    "screen_open",
    "Layar terbuka",
    "Open only a source-established hinged screen or laptop lid. Preserve hinge limits, original keyboard, screen design and source-visible interior; do not invent an app, screen reading or a hinge on a non-hinged device.",
  ),
  display(
    "screen_closed",
    "Layar tertutup",
    "Show the source-established hinged device closed, preserving its actual outer shell, thickness, ports and hinge. Do not add a hinge to a device that has none.",
  ),
  display(
    "book_open",
    "Buku terbuka",
    "Open the actual book, notebook or folder to source-established pages. Preserve binding and visible page design; invent no writing, diagrams or printed content.",
  ),
  display(
    "book_closed",
    "Buku tertutup",
    "Show the actual book or notebook closed with its original cover and binding visible. Preserve source print and page-block thickness.",
  ),
  display(
    "case_interior",
    "Sisi dalam",
    "Show the actual inner face and source-supported edges of the phone case. Keep camera and button cutouts accurate; do not fabricate an unseen lining or internal texture.",
  ),
  display(
    "pair_display",
    "Sepasang",
    "Arrange the source-established pair together with complementary viewing angles. Preserve left/right identity and show only source-supported sides; never create a missing mate.",
  ),
  display(
    "set_layout",
    "Satu set",
    "Arrange only the documented contents of the selected product set in a clear layout. Do not add a cable, charger, utensil, accessory or spare part merely because it is typical for the category.",
  ),
  display(
    "swatch",
    "Swatch",
    "Show a source-established swatch or dispensed texture alongside the original product. Preserve actual color and consistency; do not invent a swatch, ingredient, skin claim or cosmetic result.",
  ),
  display(
    "plated",
    "Disajikan",
    "Present only the source-established food or contents on its original or plain suitable serving surface. Preserve actual portions, texture and ingredients; do not invent garnish, steam or nutrition claims.",
  ),
  display(
    "dress_form",
    "Torso",
    "Display the garment on an appropriately sized inanimate retail dress form with no head, face, hands or living skin. Let fabric rest on the shoulders and torso with natural ease; do not stretch the garment or alter its cut. Keep the original hem visible and use a discreet stable stand only as needed.",
  ),
  display(
    "lower_body_form",
    "Manekin bawahan",
    "Use a neutral inanimate waist-and-leg retail display form sized to the original trousers or skirt. Support the actual waistband, allow realistic ease at hips and crotch, and preserve leg separation only for trousers; never split a skirt into legs. No upper torso, face, skin or human feet.",
  ),
  display(
    "head_form",
    "Manekin kepala",
    "Use a featureless inanimate head-and-shoulder retail form for the actual hijab, scarf or hat. No face details, hair, eyelashes, skin or human identity. Preserve natural crown volume, neckline support and gravity-driven fabric drape without adding pins or trims to the product.",
  ),
  display(
    "foot_form",
    "Dudukan sepatu",
    "Use a neutral inanimate footwear display insert only to support the actual shoe opening and original volume. No living feet, skin, socks or legs; do not stretch the upper or alter the sole. Keep the original shoe as the subject.",
  ),
  display(
    "accessory_form",
    "Dudukan aksesori",
    "Use a simple neutral retail jewelry bust or purpose-built accessory stand appropriate to the source item. Support it at its actual attachment points and preserve its real curvature, length and weight. No living body, face, skin or invented fastenings.",
  ),
  display(
    "packaged",
    "Dengan kemasan",
    "Include only original packaging that appears in the supplied references; preserve its actual print and dimensions.",
  ),
] as const;
export type PresentationId = (typeof PRESENTATION_IDS)[number];
type ResolvedProductType = Exclude<ProductType, "auto">;

/** Explicit physical arrangements per product type; broad families do not imply compatibility. */
export const PRODUCT_PRESENTATIONS = {
  top: [
    "worn",
    "hanger",
    "flat_lay",
    "folded",
    "rolled",
    "draped",
    "dress_form",
  ],
  bottom: [
    "worn",
    "hanger",
    "flat_lay",
    "folded",
    "rolled",
    "draped",
    "lower_body_form",
  ],
  outerwear: ["worn", "hanger", "flat_lay", "folded", "draped", "dress_form"],
  dress: ["worn", "hanger", "flat_lay", "folded", "draped", "dress_form"],
  shoes: [
    "worn",
    "flat_lay",
    "held",
    "pedestal",
    "pair_display",
    "set_layout",
    "foot_form",
  ],
  bag: [
    "worn",
    "held",
    "upright",
    "lying",
    "pedestal",
    "open_layout",
    "suspended",
    "set_layout",
  ],
  hijab: [
    "worn",
    "hanger",
    "flat_lay",
    "folded",
    "rolled",
    "draped",
    "head_form",
  ],
  headwear: [
    "worn",
    "held",
    "lying",
    "pedestal",
    "suspended",
    "set_layout",
    "head_form",
  ],
  accessory: [
    "worn",
    "held",
    "flat_lay",
    "pedestal",
    "suspended",
    "pair_display",
    "set_layout",
    "accessory_form",
  ],
  phone_case: [
    "held",
    "flat_lay",
    "lying",
    "installed",
    "case_interior",
    "leaning",
    "set_layout",
  ],
  powerbank: [
    "held",
    "lying",
    "flat_lay",
    "pedestal",
    "in_use",
    "leaning",
    "set_layout",
  ],
  charger: [
    "held",
    "lying",
    "flat_lay",
    "installed",
    "in_use",
    "leaning",
    "set_layout",
  ],
  cable: [
    "held",
    "flat_lay",
    "lying",
    "installed",
    "in_use",
    "suspended",
    "set_layout",
  ],
  phone: [
    "held",
    "lying",
    "flat_lay",
    "pedestal",
    "mounted",
    "in_use",
    "leaning",
    "set_layout",
  ],
  audio: [
    "worn",
    "held",
    "lying",
    "flat_lay",
    "pedestal",
    "in_use",
    "open_layout",
    "upright",
    "suspended",
    "set_layout",
    "pair_display",
  ],
  wearable: [
    "worn",
    "held",
    "lying",
    "flat_lay",
    "pedestal",
    "in_use",
    "upright",
    "mounted",
    "set_layout",
  ],
  computer: [
    "lying",
    "pedestal",
    "in_use",
    "upright",
    "leaning",
    "mounted",
    "set_layout",
  ],
  camera: [
    "held",
    "lying",
    "pedestal",
    "mounted",
    "in_use",
    "open_layout",
    "upright",
    "leaning",
    "set_layout",
  ],
  electronics: [
    "held",
    "lying",
    "flat_lay",
    "pedestal",
    "in_use",
    "upright",
    "leaning",
    "mounted",
    "wall_mounted",
    "set_layout",
  ],
  tumbler: [
    "held",
    "upright",
    "lying",
    "pedestal",
    "in_use",
    "open_layout",
    "leaning",
    "set_layout",
  ],
  kitchenware: [
    "held",
    "upright",
    "lying",
    "flat_lay",
    "in_use",
    "open_layout",
    "suspended",
    "set_layout",
  ],
  furniture: ["in_use", "upright", "wall_mounted", "set_layout"],
  home: [
    "upright",
    "lying",
    "in_use",
    "held",
    "flat_lay",
    "suspended",
    "wall_mounted",
    "set_layout",
  ],
  skincare: [
    "held",
    "upright",
    "lying",
    "flat_lay",
    "pedestal",
    "in_use",
    "open_layout",
    "swatch",
    "set_layout",
  ],
  cosmetics: [
    "held",
    "upright",
    "lying",
    "flat_lay",
    "pedestal",
    "in_use",
    "open_layout",
    "swatch",
    "set_layout",
  ],
  fragrance: [
    "held",
    "upright",
    "lying",
    "pedestal",
    "in_use",
    "open_layout",
    "set_layout",
  ],
  food: [
    "held",
    "upright",
    "flat_lay",
    "pedestal",
    "open_layout",
    "plated",
    "set_layout",
  ],
  packaging: [
    "held",
    "upright",
    "lying",
    "flat_lay",
    "open_layout",
    "set_layout",
  ],
  toy: [
    "held",
    "lying",
    "flat_lay",
    "pedestal",
    "in_use",
    "open_layout",
    "upright",
    "set_layout",
  ],
  tools: [
    "held",
    "lying",
    "flat_lay",
    "in_use",
    "open_layout",
    "suspended",
    "mounted",
    "set_layout",
  ],
  sport: [
    "held",
    "lying",
    "flat_lay",
    "in_use",
    "upright",
    "suspended",
    "set_layout",
  ],
  stationery: [
    "held",
    "lying",
    "flat_lay",
    "in_use",
    "open_layout",
    "upright",
    "set_layout",
  ],
  laptop: [
    "lying",
    "leaning",
    "screen_open",
    "screen_closed",
    "in_use",
    "set_layout",
  ],
  monitor: ["upright", "mounted", "wall_mounted", "in_use", "set_layout"],
  keyboard: ["lying", "flat_lay", "leaning", "in_use", "set_layout"],
  mouse: ["held", "lying", "flat_lay", "in_use", "set_layout"],
  headphones: [
    "worn",
    "held",
    "lying",
    "suspended",
    "mounted",
    "in_use",
    "set_layout",
  ],
  earbuds: [
    "worn",
    "held",
    "lying",
    "flat_lay",
    "pair_display",
    "open_layout",
    "in_use",
    "set_layout",
  ],
  speaker: [
    "upright",
    "lying",
    "held",
    "mounted",
    "wall_mounted",
    "in_use",
    "set_layout",
  ],
  microphone: ["held", "mounted", "suspended", "lying", "in_use", "set_layout"],
  lens: ["held", "upright", "lying", "installed", "mounted", "set_layout"],
  book: [
    "held",
    "lying",
    "flat_lay",
    "upright",
    "leaning",
    "book_open",
    "book_closed",
    "set_layout",
  ],
  pen: ["held", "lying", "flat_lay", "upright", "in_use", "set_layout"],
  plate: ["held", "upright", "lying", "flat_lay", "plated", "set_layout"],
  cutlery: ["held", "lying", "flat_lay", "in_use", "set_layout"],
  storage_container: [
    "held",
    "upright",
    "lying",
    "open_layout",
    "in_use",
    "set_layout",
  ],
  small_appliance: ["upright", "in_use", "open_layout", "set_layout"],
  other: ["lying", "upright", "held", "flat_lay", "set_layout"],
} satisfies Record<ResolvedProductType, PresentationId[]>;

export const DISPLAY_FORM_IDS: readonly PresentationId[] = [
  "dress_form",
  "lower_body_form",
  "head_form",
  "foot_form",
  "accessory_form",
];
export function isDisplayForm(presentation: PresentationId) {
  return DISPLAY_FORM_IDS.includes(presentation);
}

const HANGER_DIRECTIONS: Partial<
  Record<ResolvedProductType, { instruction: string }>
> = {
  top: {
    instruction:
      "Use a correctly sized gently curved shoulder hanger with smooth rounded tips, seated inside the actual shoulder seams. Let the neckline, placket and sleeves hang under gravity with soft fabric folds. No pointed shoulder dents, pinched collar, inflated chest or rigidly outstretched sleeves.",
  },
  outerwear: {
    instruction:
      "Use a broad contoured coat hanger that supports the actual jacket shoulder line and its weight without stretching it. Preserve the lapel roll, sleeve volume and natural hem fall; do not force the jacket flat or inflate it into a hidden body.",
  },
  dress: {
    instruction:
      "Use a suitable contoured dress hanger, supporting the actual shoulders or existing straps with non-slip notches only where needed. Preserve the neckline, waist construction, skirt weight and full hem with natural gravity-driven folds. Do not add straps or widen the original shoulders.",
  },
  bottom: {
    instruction:
      "Use a minimal waistband clip hanger, with two discreet padded clips supporting the actual waistband at balanced points. Preserve waistband width without pinching or stretching it. Let the complete trouser legs or skirt length hang naturally; separate trouser legs gently, preserve the real crotch and creases, and never give a skirt a split or two legs.",
  },
  hijab: {
    instruction:
      "Use a smooth scarf bar or a broad rounded scarf ring appropriate to the actual hijab construction, supporting a wide area rather than sharp clips. Let the textile fall with believable weight, soft vertical folds and visible original edges. Do not use shirt-shaped shoulder arms, pinch the face opening, or invent folding dimensions or printed areas.",
  },
};

export function presentationOptions(
  type: ResolvedProductType,
  mode: "scene" | "standalone" = "scene",
) {
  const ids: readonly string[] = [
    "as_reference",
    "standalone",
    ...PRODUCT_PRESENTATIONS[type],
    ...(type === "furniture" ? [] : ["packaged"]),
  ];
  return PRESENTATION_DEFINITIONS.filter(
    (item) =>
      ids.includes(item.value) &&
      (mode !== "standalone" ||
        ![
          "worn",
          "held",
          "in_use",
          "installed",
          "mounted",
          "pedestal",
          "suspended",
          "wall_mounted",
          "swatch",
          "plated",
        ].includes(item.value)),
  ).map((item) =>
    item.value === "hanger" && HANGER_DIRECTIONS[type]
      ? { ...item, ...HANGER_DIRECTIONS[type]! }
      : item,
  );
}

/** Which controls make sense for this physical arrangement, used by both UI and prompt. */
export function presentationCapabilities(
  type: ResolvedProductType,
  presentation: PresentationId,
  mode: "scene" | "standalone" = "scene",
) {
  const family = productTypeDefinition(type).family;
  return {
    displayMaterial: isDisplayForm(presentation),
    grouping: ![
      "worn",
      "installed",
      "in_use",
      "mounted",
      "wall_mounted",
    ].includes(presentation),
    cableLayout: type === "cable",
    caseSide:
      type === "phone_case" &&
      !["installed", "case_interior"].includes(presentation),
    straw: type === "tumbler",
    hinge:
      ["laptop", "camera"].includes(type) &&
      !["screen_open", "screen_closed"].includes(presentation),
    labelFacing: [
      "tumbler",
      "skincare",
      "cosmetics",
      "fragrance",
      "food",
      "packaging",
    ].includes(type),
    usage:
      mode === "scene" &&
      ["as_reference", "worn", "held", "installed", "in_use"].includes(
        presentation,
      ),
    sleeves:
      !["folded", "rolled"].includes(presentation) &&
      ["top", "outerwear", "dress"].includes(type),
    fastening: ["top", "outerwear", "dress", "bottom", "bag"].includes(type),
    deviceState: family === "device" && !["cable", "charger"].includes(type),
    connection: family === "device",
    lidState:
      (["container", "beauty"].includes(family) && type !== "plate") ||
      ["earbuds", "lens", "pen"].includes(type),
    contentState: ["container", "food"].includes(family),
  };
}

export const DETAIL_IDS = [
  "front",
  "side",
  "back",
  "neckline",
  "collar",
  "sleeves",
  "cuffs",
  "hem",
  "waistband",
  "pockets",
  "legs",
  "sole",
  "straps",
  "fastenings",
  "texture",
  "seams",
  "ports",
  "buttons",
  "indicator",
  "display",
  "connectors",
  "camera_cutout",
  "button_cutout",
  "edges",
  "interior",
  "plug",
  "rating_label",
  "cable_length",
  "controls",
  "mesh",
  "earpads",
  "charging_case",
  "strap",
  "clasp",
  "sensors",
  "camera_lens",
  "keys",
  "hinge",
  "mount",
  "lid",
  "spout",
  "handle",
  "base",
  "capacity_mark",
  "folds",
  "brim",
  "label",
  "pump",
  "cap",
  "nozzle",
  "applicator",
  "bottle_shape",
  "ingredients_label",
  "serving",
  "packaging",
  "joints",
  "surface",
  "seal",
  "cover",
  "pages",
  "tip",
] as const;
export type ProductDetail = (typeof DETAIL_IDS)[number];
const DETAIL_LABELS: Record<ProductDetail, string> = {
  front: "Depan",
  side: "Samping",
  back: "Belakang",
  neckline: "Garis leher",
  collar: "Kerah",
  sleeves: "Lengan",
  cuffs: "Manset",
  hem: "Ujung pakaian",
  waistband: "Pinggang",
  pockets: "Saku",
  legs: "Kaki / penopang",
  sole: "Sol",
  straps: "Tali",
  fastenings: "Kancing / pengait",
  texture: "Tekstur",
  seams: "Jahitan",
  ports: "Port",
  buttons: "Tombol",
  indicator: "Indikator",
  display: "Layar",
  connectors: "Konektor",
  camera_cutout: "Lubang kamera",
  button_cutout: "Lubang tombol",
  edges: "Tepi",
  interior: "Bagian dalam",
  plug: "Steker",
  rating_label: "Label spesifikasi",
  cable_length: "Bentangan kabel",
  controls: "Kontrol",
  mesh: "Kisi speaker",
  earpads: "Bantalan telinga",
  charging_case: "Case pengisian",
  strap: "Tali jam",
  clasp: "Pengunci",
  sensors: "Sensor",
  camera_lens: "Lensa kamera",
  keys: "Tuts",
  hinge: "Engsel",
  mount: "Dudukan",
  lid: "Tutup",
  spout: "Mulut / cerat",
  handle: "Pegangan",
  base: "Alas",
  capacity_mark: "Penanda kapasitas",
  folds: "Lipatan",
  brim: "Pinggiran topi",
  label: "Label",
  pump: "Pompa",
  cap: "Penutup",
  nozzle: "Nosel",
  applicator: "Aplikator",
  bottle_shape: "Bentuk botol",
  ingredients_label: "Label bahan",
  serving: "Sajian",
  packaging: "Kemasan",
  joints: "Sambungan",
  surface: "Permukaan",
  seal: "Segel",
  cover: "Sampul",
  pages: "Halaman",
  tip: "Ujung alat",
};
export const DETAIL_OPTIONS = DETAIL_IDS.map((value) => ({
  value,
  label: DETAIL_LABELS[value],
}));
export function detailOptions(type: Exclude<ProductType, "auto">) {
  const ids = [
    "front",
    "side",
    "back",
    "texture",
    ...productTypeDefinition(type).details,
    ...(["clothing", "accessory"].includes(
      productTypeDefinition(type).family,
    ) && type !== "phone_case"
      ? ["seams"]
      : []),
  ];
  return DETAIL_OPTIONS.filter((item) => ids.includes(item.value));
}

const interaction = (label: string, value: string) => ({ label, value });
export function usageOptions(
  type: Exclude<ProductType, "auto">,
  presentation: PresentationId = "as_reference",
) {
  if (
    !["as_reference", "worn", "held", "installed", "in_use"].includes(
      presentation,
    )
  )
    return [];
  if (presentation === "held")
    return [
      interaction(
        "Dipegang tanpa menutupi detail",
        "Hold the original product at realistic scale with a supplied hand reference. Keep its identifying details visible; do not wear, install or activate it merely because it is held.",
      ),
    ];
  switch (type) {
    case "dress":
      return [
        interaction(
          "Siluet utuh",
          "Wear the dress naturally, preserving its actual neckline, waist construction, length and complete hem.",
        ),
        interaction(
          "Jatuh bahan",
          "Use a modest pose that shows the original fabric drape; do not add slits, change coverage or redesign the garment.",
        ),
      ];
    case "shoes":
      return [
        interaction(
          "Dipakai sepasang",
          "Wear the source pair naturally, preserving each shoe, toe shape, heel, sole and fastening. Invent no extra pair.",
        ),
        interaction(
          "Samping dan sol",
          "Show only the side or sole established by source references, keeping the entire footwear within the selected crop.",
        ),
      ];
    case "headwear":
      return [
        interaction(
          "Menghadap depan",
          "Wear the hat facing forward, preserving crown, brim and actual branding.",
        ),
        interaction(
          "Sudut 3/4",
          "Use a slight head angle to reveal the source-supported brim and crown without changing the hat geometry.",
        ),
      ];
    case "accessory":
      return [
        interaction(
          "Dipakai pada area terkait",
          "Place the actual accessory naturally on the relevant source body area only, preserving original dimensions and fastening.",
        ),
        interaction(
          "Dipegang sebagai detail",
          "Hold the accessory unobstructed at realistic scale using a supplied hand reference.",
        ),
      ];
    case "top":
      return [
        interaction("Dibiarkan keluar", "Wear the top untucked."),
        interaction(
          "Dimasukkan ke bawahan",
          "Tuck the top into the bottom garment.",
        ),
        interaction(
          "French tuck",
          "Tuck only the front of the top; leave the sides and back naturally untucked.",
        ),
      ];
    case "outerwear":
      return [
        interaction(
          "Terbuka",
          "Wear the outerwear open over the selected source clothing.",
        ),
        interaction(
          "Tertutup",
          "Wear the outerwear closed using its existing fastening.",
        ),
      ];
    case "bottom":
      return [
        interaction(
          "Pinggang sampai kaki",
          "Wear the trousers at their source waist height. Show the waistband, both complete legs, hems and feet; keep the head and upper torso outside the frame.",
        ),
        interaction(
          "Potongan dan jatuh bahan",
          "Use a natural stance to show the original cut and drape without changing garment length or fit.",
        ),
      ];
    case "bag":
      return [
        interaction(
          "Di bahu",
          "Carry the bag on one shoulder using its original strap.",
        ),
        interaction("Di tangan", "Hold the bag naturally in one hand."),
        interaction(
          "Selempang",
          "Wear the bag crossbody using its existing strap.",
        ),
      ];
    case "hijab":
      return [
        interaction(
          "Menutup dada",
          "Drape the hijab over the chest, covering hair and neck.",
        ),
        interaction(
          "Rapi di bahu",
          "Drape the hijab neatly at the shoulders, covering hair and neck.",
        ),
      ];
    case "phone_case":
      return [
        interaction(
          "Terpasang pada HP",
          "Fit the case to its source-supported phone, aligning the existing camera, button and port cutouts exactly.",
        ),
        interaction(
          "Bagian dalam dan tepi",
          "Present the actual interior and protective edges only if established by source photos; do not fabricate a compatible phone.",
        ),
      ];
    case "powerbank":
      return [
        interaction(
          "Mengisi daya perangkat",
          "Connect the original powerbank with a source-supported cable and compatible device only when all are established by references. Preserve exact ports; do not invent wattage, capacity or charging graphics.",
        ),
        interaction(
          "Port dan indikator",
          "Angle the powerbank to show its actual ports and indicator without inventing illuminated segments or display readings.",
        ),
      ];
    case "charger":
    case "cable":
      return [
        interaction(
          "Terhubung",
          "Connect only the actual matching source-supported plugs and ports. Preserve connector orientation and cable geometry; invent no adapters or power specifications.",
        ),
        interaction(
          "Konektor diperlihatkan",
          "Show the actual connector ends clearly with the cable arranged naturally, without impossible bends.",
        ),
      ];
    case "tumbler":
      return [
        interaction(
          "Dipegang pada badan",
          "Hold the tumbler naturally without hiding its actual surface, handle or lid.",
        ),
        interaction(
          "Tutup diperlihatkan",
          "Show the original lid and opening only where supported by references. Preserve threads, gasket and spout; invent no hidden interior.",
        ),
        interaction(
          "Menuang",
          "Demonstrate a modest pouring action only if the original opening and contents are established; make no leakproof, thermal or capacity claims.",
        ),
      ];
    case "phone":
      return [
        interaction(
          "Penggunaan satu tangan",
          "Hold the device naturally; keep its exact camera layout, buttons and source screen content.",
        ),
        interaction(
          "Layar dan kamera",
          "Present the source-visible screen and camera details; invent no apps, UI, messages or specifications.",
        ),
      ];
    case "audio":
      return [
        interaction(
          "Dipakai secara natural",
          "Use the original headphones or earbuds with source-supported placement and realistic scale.",
        ),
        interaction(
          "Kontrol dan pengisian",
          "Demonstrate only visible controls or the actual charging case; do not invent LEDs or sound performance.",
        ),
      ];
    case "wearable":
      return [
        interaction(
          "Dipakai di pergelangan",
          "Place the original watch naturally on the supplied wrist reference. Preserve strap, clasp and source dial; invent no readings.",
        ),
        interaction(
          "Dial dan pengunci",
          "Show the original dial and clasp unobstructed without inventing hidden sensors.",
        ),
      ];
    case "laptop":
    case "monitor":
    case "keyboard":
    case "mouse":
    case "computer":
      return [
        interaction(
          "Penggunaan di meja",
          "Arrange the actual device on a desk with natural hand placement; preserve source screen, keys and compatible accessories only.",
        ),
      ];
    case "camera":
      return [
        interaction(
          "Dipegang siap pakai",
          "Hold the original camera naturally with source-supported lens and mount, keeping actual controls visible.",
        ),
      ];
    case "skincare":
    case "cosmetics":
    case "fragrance":
      return [
        interaction(
          "Menunjukkan kemasan",
          "Hold the original packaging with its source label visible; preserve exact print and cap design.",
        ),
        interaction(
          "Aplikator / pompa",
          "Show only the original visible applicator, pump or nozzle; invent no texture, swatch or efficacy claims.",
        ),
      ];
    case "food":
      return [
        interaction(
          "Kemasan dan sajian",
          "Present only the original packaging and source-visible contents. Do not invent ingredients, serving size or nutritional claims.",
        ),
      ];
    case "headphones":
      return [
        interaction(
          "Dipakai di kepala",
          "Wear the actual headphones naturally on the supplied model reference, preserving earcups, pads, headband and cable routing.",
        ),
        interaction(
          "Diletakkan di leher",
          "Rest the original headphones around the supplied neck only when the source headband construction allows it. Do not force the full face into the selected crop.",
        ),
      ];
    case "earbuds":
      return [
        interaction(
          "Dipakai di telinga",
          "Place the actual source earbuds naturally in the supplied ears without inventing a stem, silicone tip or attachment.",
        ),
        interaction(
          "Dari case pengisian",
          "Show the actual source earbuds beside or being removed from their established charging case; invent no contacts, LEDs or battery readings.",
        ),
      ];
    case "speaker":
      return [
        interaction(
          "Kontrol diperlihatkan",
          "Show only the original speaker controls and source-supported connection. Do not visualize sound waves, performance figures or an invented app.",
        ),
      ];
    case "microphone":
      return [
        interaction(
          "Siap berbicara",
          "Position the original microphone near the supplied speaker or on its actual compatible mount; preserve grille, connector and realistic scale.",
        ),
      ];
    case "lens":
      return [
        interaction(
          "Terpasang pada kamera",
          "Fit the actual lens only to a reference-established compatible camera mount, preserving its true barrel, controls and glass.",
        ),
        interaction(
          "Ring lensa diperlihatkan",
          "Present only source-visible focus/zoom rings and markings, preserving exact source print and range.",
        ),
      ];
    case "book":
      return [
        interaction(
          "Dibaca",
          "Use the actual source book in a natural reading position; show only source-established pages and print.",
        ),
        interaction(
          "Membuka halaman",
          "Turn only a source-established page, preserving binding, paper thickness and original content.",
        ),
      ];
    case "pen":
      return [
        interaction(
          "Menulis",
          "Hold the original writing tool with a natural grip and source-supported tip. Do not invent handwriting, drawings or a performance claim.",
        ),
      ];
    case "plate":
      return [
        interaction(
          "Sajian di piring",
          "Use only source-established food or contents; preserve the actual plate profile, edge and interior pattern.",
        ),
      ];
    case "cutlery":
      return [
        interaction(
          "Pegangan alami",
          "Hold the original utensil by its actual handle at realistic scale; use only source-supported food or objects.",
        ),
      ];
    case "storage_container":
      return [
        interaction(
          "Membuka tutup",
          "Open only the actual source-established lid and latch, preserving seal, hinge and shape. Do not invent a hidden compartment.",
        ),
        interaction(
          "Menyimpan isi",
          "Show only source-established contents at their actual scale; invent no capacity, leakproof or food-safety claims.",
        ),
      ];
    case "small_appliance":
      return [
        interaction(
          "Menggunakan kontrol",
          "Show source-supported operation using only the actual controls and documented accessories. No invented functions, power values or results.",
        ),
      ];
    case "kitchenware":
      return [
        interaction(
          "Pegangan dan penggunaan",
          "Use the actual utensil by its established handle with natural scale and motion; add no food, flame or cooking result absent from the sources.",
        ),
      ];
    case "furniture":
      return [
        interaction(
          "Duduk / penggunaan sesuai fungsi",
          "Use the actual furniture naturally at realistic scale, only for its source-established purpose. Preserve joints, proportions and load-bearing structure.",
        ),
      ];
    case "home":
      return [
        interaction(
          "Penempatan sesuai fungsi",
          "Position and use the actual home product according to source-established function; invent no hidden mechanism or electrical feature.",
        ),
      ];
    case "toy":
      return [
        interaction(
          "Dipegang / dimainkan",
          "Interact naturally with the actual toy using only source-established joints and moving parts. Add no new accessories or alternate forms.",
        ),
      ];
    case "tools":
      return [
        interaction(
          "Pegangan kerja",
          "Grip the actual tool naturally by its established handle; demonstrate only reference-supported operation. Invent no mechanism, protective rating or work result.",
        ),
      ];
    case "sport":
      return [
        interaction(
          "Gerakan penggunaan",
          "Demonstrate natural use of the actual sports equipment with realistic grip and scale; preserve material, shape and original markings.",
        ),
      ];
    case "stationery":
      return [
        interaction(
          "Penggunaan di meja",
          "Arrange the actual stationery naturally on a work surface. Only depict its source-supported function and print; invent no writing or pages.",
        ),
      ];
    case "electronics":
      return [
        interaction(
          "Kontrol dan koneksi",
          "Demonstrate only the source-established controls and matching connectors. Invent no UI, readings, wattage, hidden ports or compatibility.",
        ),
      ];
    case "packaging":
      return [
        interaction(
          "Membuka kemasan",
          "Open only the original source-established packaging at its actual flap or seal; invent no contents or hidden print.",
        ),
      ];
    default:
      return [
        interaction(
          "Menunjukkan detail",
          "Present one source-supported functional detail while preserving the complete product identity and realistic scale.",
        ),
        interaction(
          "Demonstrasi penggunaan",
          "Demonstrate only documented or visibly established use; do not invent mechanisms, accessories, hidden surfaces or performance claims.",
        ),
      ];
  }
}

export const PRODUCT_LAYOUT_IDS = [
  "as_reference",
  "row",
  "grid",
  "staggered",
  "stack",
  "fan",
  "nested",
  "radial",
] as const;
export const PRODUCT_LAYOUTS = [
  {
    value: "as_reference",
    label: "Sesuai referensi",
    instruction: "Preserve the established arrangement.",
  },
  {
    value: "row",
    label: "Berjajar",
    instruction:
      "Arrange the requested units in one clear row without obscuring identifying details.",
  },
  {
    value: "grid",
    label: "Grid teratur",
    instruction:
      "Arrange the requested units in an orderly grid; each unit remains individually legible.",
  },
  {
    value: "staggered",
    label: "Bertingkat maju–mundur",
    instruction:
      "Stagger the units in depth with realistic scale and stable contact; do not imply size differences or add units.",
  },
  {
    value: "stack",
    label: "Ditumpuk",
    instruction:
      "Stack only physically stackable source products with stable contact and realistic weight. Keep identifying details visible; do not squash rigid products.",
  },
  {
    value: "fan",
    label: "Kipas / menyebar",
    instruction:
      "Fan the requested units out with limited overlap and visible identifying details. Preserve each actual unit and its original geometry.",
  },
  {
    value: "nested",
    label: "Bersarang / saling masuk",
    instruction:
      "Nest matching units only where source-established shape and dimensions permit. Do not intersect solid surfaces or imply a nesting feature without evidence.",
  },
  {
    value: "radial",
    label: "Melingkar",
    instruction:
      "Arrange the requested units radially around a clear center, preserving their actual count, shape and relative scale.",
  },
] as const;
export function productLayoutOptions(type: ResolvedProductType) {
  return PRODUCT_LAYOUTS.filter((option) => {
    if (option.value === "stack")
      return [
        "top",
        "bottom",
        "outerwear",
        "dress",
        "hijab",
        "phone_case",
        "phone",
        "powerbank",
        "packaging",
        "stationery",
        "kitchenware",
        "home",
        "book",
        "plate",
        "storage_container",
      ].includes(type);
    if (option.value === "nested")
      return [
        "tumbler",
        "kitchenware",
        "packaging",
        "home",
        "plate",
        "storage_container",
      ].includes(type);
    if (option.value === "fan")
      return [
        "top",
        "bottom",
        "hijab",
        "accessory",
        "phone_case",
        "stationery",
        "cosmetics",
        "book",
        "pen",
        "cutlery",
      ].includes(type);
    return true;
  });
}

/** Category-specific display controls; shared labels and instructions for every workflow. */
export const PRODUCT_DISPLAY_FIELDS = [
  {
    key: "displayMaterial",
    label: "Bahan display",
    options: [
      {
        value: "matte_neutral",
        label: "Netral doff",
        instruction:
          "Use a plain matte neutral retail display form, visibly inanimate and subordinate to the product. Avoid living skin texture, glossy plastic glare or facial features.",
      },
      {
        value: "matte_ivory",
        label: "Gading doff",
        instruction:
          "Use a plain matte ivory retail display form with subtle diffuse shading; keep it distinct from skin and less visually dominant than the product.",
      },
      {
        value: "matte_black",
        label: "Hitam doff",
        instruction:
          "Use a plain matte black retail display form, with controlled highlights that retain separation from dark garments without changing their color.",
      },
      {
        value: "linen",
        label: "Berlapis linen",
        instruction:
          "Use a neutral linen-covered tailoring form with restrained woven surface texture. This texture belongs only to the display form; do not transfer it onto the product or add decorative markings.",
      },
    ],
  },
  {
    key: "cableLayout",
    label: "Penataan kabel",
    options: [
      { value: "as_reference", label: "Sesuai referensi", instruction: "" },
      {
        value: "extended",
        label: "Dibentangkan",
        instruction:
          "Extend the original cable naturally without stretching, changing length or inventing connectors.",
      },
      {
        value: "loose_coil",
        label: "Gulungan longgar",
        instruction:
          "Coil the original cable loosely with realistic bend radius and both source connectors visible.",
      },
      {
        value: "figure_eight",
        label: "Gulungan angka delapan",
        instruction:
          "Arrange the original flexible cable in a loose figure-eight without knots, impossible crossings or sharp bends.",
      },
    ],
  },
  {
    key: "caseSide",
    label: "Sisi case yang terlihat",
    options: [
      { value: "as_reference", label: "Sesuai referensi", instruction: "" },
      {
        value: "exterior",
        label: "Luar / punggung case",
        instruction:
          "Prioritize the original exterior face and exact camera cutout; do not fabricate unseen inner details.",
      },
      {
        value: "interior",
        label: "Dalam case",
        instruction:
          "Prioritize the source-established inner face and accurate cutouts; do not invent lining or texture.",
      },
      {
        value: "edge",
        label: "Tepi / ketebalan",
        instruction:
          "Show the source-established edge profile, thickness and button/port cutouts without altering their dimensions.",
      },
    ],
  },
  {
    key: "straw",
    label: "Posisi sedotan",
    options: [
      { value: "as_reference", label: "Sesuai referensi", instruction: "" },
      {
        value: "installed",
        label: "Terpasang",
        instruction:
          "Keep the original source-visible straw fitted to its actual compatible opening. Add no straw when the product has none.",
      },
      {
        value: "beside",
        label: "Diletakkan di samping",
        instruction:
          "Place only the original detachable straw beside the container at its actual relative size. Do not invent an accessory.",
      },
      {
        value: "removed",
        label: "Tidak ditampilkan",
        instruction:
          "Exclude the straw from view without altering the source lid design or inventing a sealed opening.",
      },
    ],
  },
  {
    key: "hinge",
    label: "Posisi layar / engsel",
    options: [
      { value: "as_reference", label: "Sesuai referensi", instruction: "" },
      {
        value: "closed",
        label: "Tertutup",
        instruction:
          "Close only an actual source-established hinged lid/screen. Preserve its real shell, thickness and hinge.",
      },
      {
        value: "half_open",
        label: "Terbuka sebagian",
        instruction:
          "Show the actual hinged screen partly open within its documented motion range; invent no hinge, keyboard, interior or screen content.",
      },
      {
        value: "right_angle",
        label: "Terbuka sekitar 90°",
        instruction:
          "Open the actual source-established hinged screen to approximately 90 degrees only if its construction permits. Preserve the source screen content.",
      },
    ],
  },
  {
    key: "labelFacing",
    label: "Arah label / merek asli",
    options: [
      { value: "as_reference", label: "Sesuai referensi", instruction: "" },
      {
        value: "camera",
        label: "Menghadap kamera",
        instruction:
          "Orient the source label toward the camera where product geometry permits; preserve exact print without redrawing, translating or inventing claims.",
      },
      {
        value: "three_quarter",
        label: "Terlihat dari sudut 3/4",
        instruction:
          "Keep the original label readable on a three-quarter view, preserving curvature, perspective and exact source lettering.",
      },
      {
        value: "side",
        label: "Samping",
        instruction:
          "Prioritize the actual side label or side profile only if the source establishes it; invent no unseen print.",
      },
    ],
  },
] as const;

export const PRODUCT_PHOTO_VIEWS = [
  { value: "primary", label: "Foto utama", caption: "PRIMARY PHOTO" },
  { value: "front", label: "Tampak depan", caption: "FRONT VIEW" },
  { value: "back", label: "Tampak belakang", caption: "BACK VIEW" },
  { value: "side", label: "Tampak samping", caption: "SIDE VIEW" },
  { value: "three_quarter", label: "Sudut 3/4", caption: "THREE-QUARTER VIEW" },
  { value: "top", label: "Tampak atas", caption: "TOP VIEW" },
  { value: "bottom", label: "Tampak bawah", caption: "BOTTOM VIEW" },
  { value: "detail", label: "Detail produk", caption: "DETAIL VIEW" },
  { value: "reference", label: "Foto referensi", caption: "PRODUCT REFERENCE" },
] as const;
export const productPhotoViewSchema = z.enum(
  PRODUCT_PHOTO_VIEWS.map((view) => view.value),
);
export type ProductPhotoView = z.infer<typeof productPhotoViewSchema>;
export const productPresentationSchema = z.object({
  referencePhotos: z
    .array(
      z.object({
        photoId: z.string().min(1),
        // Legacy workflow labels; current labels live on product.photos[].view.
        view: productPhotoViewSchema.optional(),
      }),
    )
    .min(1)
    .max(12)
    .refine(
      (photos) =>
        new Set(photos.map((photo) => photo.photoId)).size === photos.length,
      "Foto referensi tidak boleh berulang.",
    )
    .optional(),
  productId: z.string().min(1),
  productType: z.enum(PRODUCT_TYPE_IDS).default("auto"),
  inFrame: z.boolean().default(true),
  presentation: z.enum(PRESENTATION_IDS).default("as_reference"),
  wearing: z.string().max(1000).default(""),
  sleeves: z.enum(["as_reference", "down", "rolled"]).default("as_reference"),
  fastening: z.enum(["as_reference", "open", "closed"]).default("as_reference"),
  visibleDetails: z
    .array(z.enum(DETAIL_IDS))
    .max(DETAIL_IDS.length)
    .default([]),
  note: z.string().max(1500).default(""),
  orientation: z
    .enum([
      "as_reference",
      "front",
      "three_quarter",
      "side",
      "back",
      "top",
      "bottom",
    ])
    .default("as_reference"),
  deviceState: z
    .enum(["as_reference", "off", "on", "charging"])
    .default("as_reference"),
  connection: z
    .enum(["as_reference", "connected", "disconnected"])
    .default("as_reference"),
  lidState: z
    .enum(["as_reference", "open", "closed", "detached"])
    .default("as_reference"),
  contentState: z
    .enum(["as_reference", "empty", "filled"])
    .default("as_reference"),
  displayMaterial: z
    .enum(["matte_neutral", "matte_ivory", "matte_black", "linen"])
    .default("matte_neutral"),
  quantity: z.number().int().min(1).max(6).default(1),
  layout: z.enum(PRODUCT_LAYOUT_IDS).default("as_reference"),
  spacing: z.enum(["balanced", "close", "separated"]).default("balanced"),
  cableLayout: z
    .enum(["as_reference", "extended", "loose_coil", "figure_eight"])
    .default("as_reference"),
  caseSide: z
    .enum(["as_reference", "exterior", "interior", "edge"])
    .default("as_reference"),
  straw: z
    .enum(["as_reference", "installed", "beside", "removed"])
    .default("as_reference"),
  hinge: z
    .enum(["as_reference", "closed", "half_open", "right_angle"])
    .default("as_reference"),
  labelFacing: z
    .enum(["as_reference", "camera", "three_quarter", "side"])
    .default("as_reference"),
});
export type ProductPresentation = z.infer<typeof productPresentationSchema>;
export function createProductPresentation(
  productId: string,
): ProductPresentation {
  return productPresentationSchema.parse({ productId });
}

/** Discard incompatible hidden settings before display, saving or generating a prompt. */
export function normalizeProductPresentation(
  value: ProductPresentation,
  product: PresentationProduct,
  mode: "scene" | "standalone" = "scene",
): ProductPresentation {
  const type = productDirectionType(product);
  const options = presentationOptions(type, mode);
  const presentation = options.some(
    (option) => option.value === value.presentation,
  )
    ? value.presentation
    : mode === "standalone"
      ? "standalone"
      : "as_reference";
  const capabilities = presentationCapabilities(type, presentation, mode);
  const grouped = capabilities.grouping && value.quantity > 1;
  return {
    ...value,
    productType: type,
    presentation,
    displayMaterial: capabilities.displayMaterial
      ? value.displayMaterial
      : "matte_neutral",
    layout:
      capabilities.grouping &&
      value.quantity > 1 &&
      productLayoutOptions(type).some((option) => option.value === value.layout)
        ? value.layout
        : "as_reference",
    spacing:
      capabilities.grouping && value.quantity > 1 ? value.spacing : "balanced",
    cableLayout: capabilities.cableLayout ? value.cableLayout : "as_reference",
    caseSide:
      presentation === "case_interior"
        ? "interior"
        : capabilities.caseSide
          ? value.caseSide
          : "as_reference",
    straw: capabilities.straw ? value.straw : "as_reference",
    hinge: capabilities.hinge ? value.hinge : "as_reference",
    labelFacing: capabilities.labelFacing ? value.labelFacing : "as_reference",
    wearing:
      capabilities.usage &&
      !(grouped && value.layout !== "as_reference") &&
      usageOptions(type, presentation).some(
        (option) => option.value === value.wearing,
      )
        ? value.wearing
        : "",
    sleeves: capabilities.sleeves ? value.sleeves : "as_reference",
    fastening: capabilities.fastening ? value.fastening : "as_reference",
    deviceState: capabilities.deviceState ? value.deviceState : "as_reference",
    connection: capabilities.connection ? value.connection : "as_reference",
    lidState: capabilities.lidState ? value.lidState : "as_reference",
    contentState: capabilities.contentState
      ? value.contentState
      : "as_reference",
    visibleDetails: value.visibleDetails.filter((detail) =>
      detailOptions(type).some((option) => option.value === detail),
    ),
  };
}
