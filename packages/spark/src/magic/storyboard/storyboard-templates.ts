import {
  createStoryboard,
  createStoryboardDirection,
  resolveStoryboardPrimaryShot,
  type Storyboard,
  type StoryboardDirection,
  type StoryboardFrame,
  type StoryboardRoomHeight,
} from "@evetry/core/storyboard";
import type { StoryboardBackgroundPhoto } from "./background-photos";
import { storyboardCatalog, type StoryboardTemplateId } from "@evetry/core/storyboard-catalog";
import {
  LEGACY_MULTI_STYLE_LOOKS,
  LEGACY_STORYBOARD_TEMPLATES,
  neutralTemplateText,
} from "./storyboard-legacy-templates";

export interface StoryboardTemplateDefaults {
  ratio?: Storyboard["ratio"];
  primaryVisual?: string;
  direction?: Partial<Omit<StoryboardDirection, "productStyles">>;
  roomHeight?: StoryboardRoomHeight;
  backgroundPresetId?: string;
}

export interface StoryboardTemplate {
  id: string;
  label: string;
  description: string;
  aiPromptGuidance?: string;
  defaults: StoryboardTemplateDefaults;
  frames: Array<Omit<StoryboardFrame, "id" | "startSource">>;
}

type TemplateFrame = StoryboardTemplate["frames"][number];
function shot(
  title: string,
  visual: string,
  motion: string,
  endVisual: string,
  bodyFraming?: StoryboardFrame["bodyFraming"],
  seconds: number = 6,
  keyframeMode: StoryboardFrame["keyframeMode"] = "start_end",
): TemplateFrame {
  return {
    title,
    visual,
    motion,
    endVisual,
    bodyFraming,
    seconds,
    motionPreset: "",
    focusProductId: null,
    keyframeMode,
  };
}

function productTemplate(
  id: StoryboardTemplateId,
  description: string,
  defaults: StoryboardTemplateDefaults,
  hero: string,
  fit: string,
  detail: string,
  closing: string,
  framing?: StoryboardFrame["bodyFraming"],
): StoryboardTemplate {
  return {
    id,
    label: storyboardCatalog[id].templateTitle,
    description,
    defaults,
    frames: [
      shot(
        "Product Look",
        hero,
        "A small straight push-in within the approved crop; retain all known product boundaries.",
        "Hold the same supported view with the product fully readable.",
        framing,
      ),
      shot(
        "Fit and Shape",
        fit,
        "A minimal natural pose adjustment within the same source-supported product angle; otherwise hold still.",
        "Hold the same supported pose and product presentation.",
        framing,
      ),
      shot(
        "Visible Detail",
        detail,
        "A restrained focus adjustment on the existing visible detail; do not magnify unresolved texture.",
        "Hold the same clear source-supported detail.",
      ),
      shot(
        "Closing Look",
        closing,
        "Hold the supported view with only minimal natural motion; do not turn to an unseen side.",
        "A stable final view preserving the selected crop and all visible product details.",
        framing,
      ),
    ],
  };
}

const PRODUCT_TEMPLATES: StoryboardTemplate[] = [
  productTemplate(
    "tops-detail",
    "Atasan → Potongan → Detail → Penutup",
    {
      ratio: "9:16",
      backgroundPresetId: "sudut-ruangan",
      roomHeight: "standard",
      primaryVisual:
        "Front-facing upper-body view of the approved top from the shoulders through its hem, keeping its collar, sleeves and cut clearly readable.",
      direction: {
        shotType:
          "upper-body fashion photograph focused on the top, framed from shoulders to hips",
        style: "catalogue",
        angle: "eye_level",
        lens: "50mm",
        depth: "balanced",
        hideFace: false,
      },
    },
    "Front-facing upper-body view of the approved top, from the shoulders through its hem. Keep the entire garment visible; do not widen into a full-body outfit shot.",
    "Show the same upper-body crop with arms relaxed and clear of the top. Reveal only source-established sleeve, collar and hem construction.",
    "Close-up of a clearly resolved collar, sleeve cuff, seam or print in the supplied top photos.",
    "Return to the same shoulder-to-hem front view with the top unobstructed.",
  ),
  productTemplate(
    "tops-full-body",
    "Paduan busana → Potongan atasan → Detail → Penutup",
    {
      ratio: "9:16",
      backgroundPresetId: "sudut-tirai",
      roomHeight: "standard",
      primaryVisual:
        "Head-to-toe front-facing view of the approved person and outfit, making the top easy to read with balanced space around the subject.",
      direction: {
        shotType: "full-length front-facing fashion catalogue photograph",
        style: "catalogue",
        angle: "eye_level",
        lens: "50mm",
        depth: "balanced",
        hideFace: false,
      },
    },
    "Head-to-toe front-facing view of the approved person and outfit, making the top easy to read.",
    "Head-to-toe relaxed stance showing the top's actual fit and drape without turning to an unsupported side.",
    "Close-up of an existing visible top fabric or stitching detail; keep the selected outfit unchanged.",
    "Head-to-toe front-facing final outfit view with the top unobstructed.",
    "full_body",
  ),
  productTemplate(
    "outerwear",
    "Tampilan → Lapisan → Detail → Penutup",
    {
      ratio: "9:16",
      backgroundPresetId: "panel-kayu",
      roomHeight: "tall",
      primaryVisual:
        "Front view of the approved jacket or outerwear from shoulders to hem with its source-established fastening state clearly readable.",
      direction: {
        shotType:
          "fashion photograph focused on outerwear, framed from shoulders to the outerwear hem",
        style: "catalogue",
        angle: "eye_level",
        lens: "50mm",
        depth: "balanced",
        hideFace: false,
      },
    },
    "Front view of the approved jacket or outerwear from shoulders to hem, with the source-established fastening state.",
    "Hold a relaxed front pose with sleeves and outerwear silhouette readable. Keep the original layering; do not open, remove or unzip the garment to reveal unseen lining.",
    "Close-up of a source-visible jacket seam, cuff, pocket or fastener. Do not operate the mechanism or invent hidden construction.",
    "Return to a stable front view with the jacket or outerwear completely readable.",
  ),
  productTemplate(
    "dress-full-body",
    "Seluruh badan → Siluet → Detail → Penutup",
    {
      ratio: "9:16",
      backgroundPresetId: "sudut-tirai",
      roomHeight: "standard",
      primaryVisual:
        "Head-to-toe front view of the approved dress or gamis with its entire hem and silhouette clearly visible.",
      direction: {
        shotType: "full-length front-facing fashion catalogue photograph",
        style: "catalogue",
        angle: "eye_level",
        lens: "50mm",
        depth: "balanced",
        hideFace: false,
      },
    },
    "Head-to-toe front view of the approved dress or gamis, with its entire hem and source-established silhouette visible.",
    "Hold a natural full-body stance showing the dress's actual drape. Keep feet grounded; do not lift the hem or expose unseen layers.",
    "Close-up of one clearly resolved dress fabric, seam or pattern detail already present in the references.",
    "Head-to-toe front-facing final pose; preserve the original dress length, volume and coverage.",
    "full_body",
  ),
  productTemplate(
    "footwear",
    "Sepasang → Bentuk → Detail → Penutup",
    {
      ratio: "9:16",
      backgroundPresetId: "sudut-ruangan",
      roomHeight: "standard",
      primaryVisual:
        "Show the approved footwear pair clearly at realistic scale with clean space around the toes, heels and soles.",
      direction: {
        shotType:
          "footwear fashion photograph focused on the selected shoes, framed from lower calves to feet",
        style: "catalogue",
        angle: "eye_level",
        lens: "50mm",
        depth: "balanced",
        hideFace: true,
      },
    },
    "Show the approved footwear pair at realistic scale in the source-established presentation, worn only if supported by the reference photos.",
    "Hold the same supported shoe angle and show its actual silhouette. Do not lift or rotate to reveal an unreferenced sole, heel or inner side.",
    "Close-up of an existing resolved upper, strap, lace or seam detail. Do not invent logos, tread patterns or unseen fasteners.",
    "Return to the complete supported footwear view, keeping both items correctly paired.",
  ),
  productTemplate(
    "bag",
    "Tampilan → Cara pakai → Detail → Penutup",
    {
      ratio: "9:16",
      backgroundPresetId: "panel-kayu",
      roomHeight: "tall",
      primaryVisual:
        "Show the entire approved bag with its shape, strap arrangement and exterior details clearly visible.",
      direction: {
        shotType:
          "fashion accessory photograph focused on the selected bag while worn or held",
        style: "catalogue",
        angle: "eye_level",
        lens: "50mm",
        depth: "balanced",
        hideFace: false,
      },
    },
    "Show the entire approved bag, preserving its actual shape, strap arrangement and source-established carrying pose.",
    "Hold the approved bag pose with its visible side unobstructed. Keep the source-established opening state; do not unzip or reveal unseen compartments.",
    "Close-up of a clearly resolved exterior stitch, strap attachment, buckle or logo from the source. Do not fabricate hardware or interior details.",
    "Return to the complete supported bag view at the same realistic scale.",
  ),
  productTemplate(
    "accessories",
    "Tampilan → Pemakaian → Detail → Penutup",
    {
      ratio: "9:16",
      backgroundPresetId: "studio",
      roomHeight: "standard",
      primaryVisual:
        "Show the complete approved accessory at realistic scale with its identifying details sharply readable.",
      direction: {
        shotType:
          "close-up fashion photograph focused on the selected accessory in its wearing position",
        style: "catalogue",
        angle: "eye_level",
        lens: "85mm",
        depth: "balanced",
        hideFace: false,
      },
    },
    "Show the complete approved accessory at realistic scale, retaining the source-established wearing or product-only presentation.",
    "Hold the supported accessory pose with its identifying details visible. Do not invent a wearer or unseen attachment mechanism.",
    "Close-up of a clearly resolved source-visible surface, clasp or ornament. Preserve exact shape, finish and any existing markings.",
    "Return to the complete supported accessory view without adding props or extra items.",
  ),
  {
    id: "phone-case",
    label: storyboardCatalog["phone-case"].templateTitle,
    description: "Genggam → Miringkan sisi → Tahan mantap",
    aiPromptGuidance:
      "Focus on the phone case held naturally in hand: identify features truly visible in the reference photos (e.g., camera cutout/bezel, side bumper, buttons, MagSafe ring, kickstand, textures/branding). Compose concise, high-signal descriptions. When frames represent a continuous physical progression or feature deployment (e.g. kickstand opening, angle rotation), use keyframeMode: 'chain_to_next' so Frame N bridges causally into Frame N+1's starting visual. When frames represent independent angles or distinct styling without state changes, use keyframeMode: 'start_only' (Style Hold). The final frame uses 'start_end' for a steady final hold or 'start_only'. Always describe the exact causal hand/finger movement for any feature state change; never let parts open or morph by themselves. Maintain clean natural grip on the outer edges.",
    defaults: {
      ratio: "9:16",
      backgroundPresetId: "meja-case",
      roomHeight: "standard",
      primaryVisual:
        "Close-up 9:16 vertical product showcase of a smartphone fitted inside the approved phone case, held naturally by a single hand along its outer edges, highlighting its exterior surface, camera surround bezel, and side rails at realistic scale.",
      direction: {
        shotType:
          "close-up product-in-hand photograph focused on the phone case held naturally",
        style: "lifestyle",
        angle: "eye_level",
        lens: "50mm",
        depth: "balanced",
        hideFace: false,
      },
    },
    frames: [
      shot(
        "Natural Hand Grip",
        "A hand naturally holds the smartphone fitted inside the approved phone case along its outer perimeter edges, fingers resting lightly on the rails without blocking the rear shell, displaying the exterior case finish and camera bezel clearly at realistic scale.",
        "The fingers and thumb gently adjust their grip along the perimeter rails, tilting the upper half of the phone slightly toward the viewer to catch soft light sheen across the exterior surface and camera bezel.",
        "The hand tilts the phone slightly forward and rotates its wrist gently to the right, bringing the camera bezel and upper corner closer into focus while keeping a secure grip on the outer edges.",
        undefined,
        6,
        "chain_to_next",
      ),
      shot(
        "Gentle Side Tilt",
        "Continuing from the tilted rear grip, the hand holds the phone case angled toward the right, showcasing the upper rear surface and raised camera surround.",
        "Using a slow, controlled wrist rotation, the hand turns the phone smoothly along its vertical axis from the angled rear view into a three-quarter side profile, highlighting the slim contour and tactile side buttons.",
        "The hand rotates the phone smoothly toward a three-quarter side profile, clearly revealing the side rail, tactile button cutouts, and edge contour.",
        undefined,
        6,
        "chain_to_next",
      ),
      shot(
        "Steady Final Hold",
        "Held in a clean three-quarter profile grip by the lower edges, the phone displays both the rear shell, camera surround, and the side rail with its tactile buttons.",
        "The fingers guide the phone smoothly back from the three-quarter profile into an upright, well-balanced hero angle and settle into a calm, steady hold with minimal micro-movement.",
        "The hand rotates the phone back into a balanced, upright rear-angled showcase pose and holds completely steady, presenting the full case design in a calm final hold.",
        undefined,
        6,
        "start_end",
      ),
    ],
  },
];

const ADAPTIVE_STYLING =
  "Choose complementary secondary clothes and footwear that suit the hero product's cut, color, material and intended use. Make this outfit visibly different from every other styled look by changing the secondary pieces and their color combination, silhouette or layering as appropriate. Preserve the hero product unchanged.";

const HERO_GARMENT_SUPPORT =
  "Choose one support suited to the actual garment: hold a shoulder hanger by its hook for a top, jacket or dress, use a clip hanger at the waistband for trousers or a skirt, or grip a sturdy shoulder seam or waistband directly with one hand. Keep the hand and the garment's point of support visible. Let the fabric hang under gravity with natural folds, weight and volume appropriate to its material. Do not stretch it flat, pose it like a flat lay, or leave any part visibly floating without support.";

const FULL_BODY_EDITORIAL_DEFAULTS: StoryboardTemplateDefaults = {
  ratio: "9:16",
  direction: {
    shotType: "full-length front-facing fashion catalogue photograph",
    style: "editorial",
    angle: "eye_level",
    lens: "50mm",
    depth: "balanced",
    hideFace: false,
  },
};

export const STORYBOARD_TEMPLATES: StoryboardTemplate[] = [
  {
    id: "transform-multi-style",
    label: storyboardCatalog["transform-multi-style"].templateTitle,
    description:
      "Joget pembuka (6 dtk) → Empat gaya (masing-masing 4 dtk)",
    defaults: {
      ...FULL_BODY_EDITORIAL_DEFAULTS,
      backgroundPresetId: "ruang-tamu",
      roomHeight: "standard",
      primaryVisual:
        "Show the referenced person head to toe standing centered on the mark facing the camera wearing the first selected hero garment, establishing identity, full-body scale, background and lighting.",
    },
    frames: [
      shot(
        "Ugly Mode Before",
        "BEFORE LOOK (NATURAL COMEDY HOOK): Standing centered on mark, facing camera, full-body view. The same referenced person has an authentic unstyled at-home look: wearing oversized thick-rimmed reading glasses slightly crooked down the nose, messy uncombed just-woke-up bedhead hair with unruly natural morning strands sticking out (no hair clips, no feminine styling), and a bare face without makeup with pale uncolored lips. Hilariously expressive comedic face toward camera (comical wide-eyed grin or funny playful smirk), already caught mid-dance with elbows bent, hands visible, knees slightly bent and feet ready for small rhythmic steps. Wearing genuine at-home loungewear: an unironed plain oversized neutral cotton T-shirt with a relaxed collar, simple plain solid-color sweat shorts (strictly plain solid dark grey or navy, no batik, no ethnic or tribal patterns), and simple rubber flip-flops with clashing colors. Authentic candid phone-camera quality without exaggerated dirt, mud, or distorted anatomy. These generic before clothes are not the selected catalogue products.",
        "Energetic playful TikTok dance from the very first moment and throughout the clip: repeat a lively left-right step-touch around the centered mark with punchy rhythmic energy and a hilariously funny expressive face. If the model is male, keep the dance completely grounded, masculine, and punchy: firm knee bounces, solid shoulder pops, and strong hand gestures; strictly no hip swaying, no feminine hip rolls, no limp wrists, no body waves, and no effeminate movements. Keep facing the fixed camera, stay on the same mark, and keep all movement inside the full-body crop; no spins, backward travel or large jumps. Preserve natural anatomy, identity and the same before clothes throughout; no outfit transformation within this clip.",
        "The model finishes an energetic dance beat in the same candid unstyled before look, centered on mark facing the camera.",
        "full_body",
        6,
        "start_only",
      ),
      shot(
        "Transformation Look 1",
        `AFTER LOOK — FIRST STYLING & GLOW UP: Head-to-toe transformation view standing on the EXACT SAME centered mark. The glasses are off, hair is neatly styled and groomed, and the model stands in a fresh, radiant look with a confident posture. Wearing the approved hero product from the reference photos. ${ADAPTIVE_STYLING} Keep the camera fixed and the model centered on the exact same standing mark. Preserve the person's identity, face, body proportions and exact product details from the reference photos.`,
        "Subtle in-place posing: stay grounded on mark, a confident posture shift and warm smile facing camera; do not step away from mark.",
        "The model settles into a poised full-body stance on mark, presenting the hero product cleanly coordinated with the first styling.",
        "full_body",
        4,
        "start_only",
      ),
      shot(
        "Style Switch Look 2",
        `AFTER LOOK — SECOND STYLING: Head-to-toe view standing on the EXACT SAME centered mark as before. The same person wears the EXACT SAME approved hero product as in the previous shot. ${ADAPTIVE_STYLING} Hair remains neat. Confident stance on mark presenting how the same hero product adapts to this second look. Keep the hero product's construction, fit and color identical, on the same standing mark.`,
        "Subtle in-place posing: stay grounded on the same mark, a small weight shift and slight turn of torso presenting the second outfit combination while keeping feet planted.",
        "Hold a stable, stylish pose on mark highlighting the same hero product in this second coordinated look.",
        "full_body",
        4,
        "start_only",
      ),
      shot(
        "Style Switch Look 3",
        `AFTER LOOK — THIRD STYLING: Head-to-toe view standing on the EXACT SAME centered mark. The same person wears the EXACT SAME approved hero product. ${ADAPTIVE_STYLING} Hair remains neat and styled. Relaxed, fashionable stance emphasizing how naturally the hero product fits a third aesthetic. Keep all details, fit, and color of the hero product intact on the same standing mark.`,
        "Subtle in-place posing: stay grounded on the same mark, a gentle lateral weight shift and graceful pose adjustment presenting the third outfit styling with feet planted.",
        "The model pauses in an elegant full-body stance on mark with the hero product clearly presented in this third styling.",
        "full_body",
        4,
        "start_only",
      ),
      shot(
        "Style Switch Look 4",
        `AFTER LOOK — FOURTH STYLING & CLOSING: Head-to-toe view standing on the EXACT SAME centered mark. The same person wears the EXACT SAME approved hero product. ${ADAPTIVE_STYLING} The model poses confidently with a welcoming smile on mark, highlighting the product's ultimate styling range. Preserve the hero product's authentic details, proportions, and color exactly on the same standing mark.`,
        "Subtle in-place closing pose: stay grounded on the same mark, gentle pose adjustment and confident smile toward the camera; retain the complete full-body outfit on mark.",
        "A polished, stable closing pose on mark with the approved hero product and fourth complete styling fully readable and grounded.",
        "full_body",
        4,
        "start_only",
      ),
    ],
  },
  {
    id: "hold-cover-multi-style",
    label: storyboardCatalog["hold-cover-multi-style"].templateTitle,
    description: "Tutup lensa sambil memegang pakaian (4 dtk) → Empat gaya (masing-masing 4 dtk)",
    defaults: {
      ...FULL_BODY_EDITORIAL_DEFAULTS,
      backgroundPresetId: "sudut-tirai",
      roomHeight: "standard",
      primaryVisual:
        "Show the referenced person head to toe standing centered on the mark facing the camera, presenting the first selected hero garment clearly so identity, scale, background and lighting are established.",
    },
    frames: [
      shot(
        "Cover the Lens",
        `HOLD AND COVER: The referenced person stands centered in plain neutral base clothes, presenting the first selected hero garment with one hand. ${HERO_GARMENT_SUPPORT} The free hand is already raised, open palm facing the lens. Preserve identity, grooming, background and lighting from the scene reference. Keep the camera fixed. The garment is held, not worn or duplicated.`,
        "Maintain the garment's visible one-handed support and natural drape while moving the open palm toward the fixed camera until it fully covers the lens. Keep anatomy and base clothes unchanged; no clothing morph. Join the separately generated first styled look after full lens coverage in the video editor.",
        "The palm fully covers the lens; person, garment and scenery are hidden. This is the cut point to the separately generated worn look.",
        "full_body", 4, "start_end",
      ),
      ...[1, 2, 3, 4].map((look) => shot(
        `Mix & Match ${look}`,
        `WORN HERO LOOK ${look}: Head-to-toe view of the same person wearing the exact same first selected hero garment from the hold intro. ${ADAPTIVE_STYLING} Preserve the hero garment's exact SKU, color, pattern, construction, fit and coverage; never replace, duplicate or hide it. Only generic unbranded secondary clothes and footwear may change, respecting the person's established coverage. Keep identity, grooming, standing mark, fixed camera, environment and lighting consistent with the scene reference. This is a separately generated outfit shot, not an on-camera transformation.`,
        "A small grounded weight shift and confident natural pose facing camera, hero garment unobstructed. Feet remain on the same mark. No spin, camera move or clothing morph. Join separate looks with edits between clips.",
        "Hold the complete styled outfit on the same centered mark with the hero garment unchanged.",
        "full_body", 4, "start_only",
      )),
    ],
  },
  {
    id: "flat-lay-zoom",
    label: storyboardCatalog["flat-lay-zoom"].templateTitle,
    description: "Lima pasangan · Foto tata datar (1 dtk) → Video mix & match (3 dtk)",
    defaults: {
      ...FULL_BODY_EDITORIAL_DEFAULTS,
      backgroundPresetId: "sudut-ruangan",
      roomHeight: "standard",
      primaryVisual:
        "Show the referenced person head to toe standing centered on the mark facing the camera wearing a clean coordinated outfit with the first selected hero product clearly visible.",
    },
    frames: [
      "relaxed everyday styling with light neutral accents",
      "polished smart-casual styling with clean lines and muted tones",
      "sporty streetwear styling with practical shapes and a bold accent",
      "understated tonal styling with a coordinated color palette",
      "statement styling with strong color contrast and one distinctive accent",
    ].map((style, index) => {
      const look = index + 1;
      const outfit = `LOOK ${look} STYLING: ${style}. Choose secondary pieces that suit the hero product and retain the same pieces, colors and footwear in both shots of this look.`;
      return {
        ...shot(
          `Mix & Match ${look}`,
          `FLAT LAY REVEAL — LOOK ${look}: Show the referenced person head to toe, already wearing the exact outfit from Tata Datar ${look}. ${outfit} If supplied, use that flat-lay photo as the authority for the coordinated outfit. Keep the hero's color, construction, fit and coverage unchanged. Keep identity, grooming, centered standing mark, camera, lighting and setting consistent with the scene reference across all five worn looks.`,
          "Begin in a confident pose and make one quick, grounded weight shift on the same mark. Keep the hero product visible and the camera fixed. Use a separate edit between looks.",
          "Hold the complete styled outfit on the same mark with the hero product clearly visible.",
          "full_body",
          3,
          "start_only",
        ),
        openingImage: {
          title: `Tata Datar ${look}`,
          visual: `FLAT LAY PRESENTATION — LOOK ${look}: Top-down 90-degree overhead photograph of the first selected hero product laid flat alongside the complete outfit for Mix & Match ${look}. ${outfit} Keep the hero product's full silhouette, fabric, construction and identifying details clearly visible. Use a clean neutral tabletop or plain linen surface with soft overhead lighting. No person, hands, body parts or mannequin.`,
          seconds: 1,
          referenceInstruction: `If the separately supplied Tata Datar ${look} image is available, match its garments, footwear and colors. Follow the scene reference for person identity and environment.`,
        },
      };
    }),
  },
  {
    id: "fashion-walk",
    label: storyboardCatalog["fashion-walk"].templateTitle,
    description: "Seluruh badan → Pose → Detail bahan → Penutup",
    defaults: {
      ...FULL_BODY_EDITORIAL_DEFAULTS,
      backgroundPresetId: "panel-kayu",
      roomHeight: "tall",
      primaryVisual:
        "Front-facing head-to-toe outfit view with natural stance, arms relaxed and clear of the garments.",
    },
    frames: [
      shot(
        "Full Look",
        "Front-facing head-to-toe outfit view, natural stance, arms relaxed and clear of the garments.",
        "A small straight push-in; keep the entire outfit within view.",
        "The same full outfit remains visible, slightly closer, with the model standing naturally.",
        "full_body",
      ),
      shot(
        "Outfit Shape",
        "Front-facing full outfit, with a subtle weight shift showing the garment drape.",
        "A gentle weight shift; keep the same supported product-facing angle.",
        "A relaxed three-quarter stance only if that view is supported by the references; otherwise remain front-facing.",
        "full_body",
      ),
      shot(
        "Fabric Detail",
        "Close-up of one clearly resolved fabric, seam or pattern detail visible in the source images.",
        "A small push-in toward the visible detail; stop before detail becomes unresolved.",
        "The same source-supported detail fills more of the image without adding texture.",
      ),
      shot(
        "Closing Pose",
        "Head-to-toe outfit view with a relaxed, confident stance and natural space around the subject.",
        "A small pose adjustment and natural breathing; no turn to an unseen side.",
        "Hold a comfortable front-facing closing pose with the complete outfit readable.",
        "full_body",
      ),
    ],
  },
  {
    id: "product-feature",
    label: storyboardCatalog["product-feature"].templateTitle,
    description: "Produk utuh → Detail fungsi → Penutup",
    defaults: {
      ratio: "9:16",
      backgroundPresetId: "studio",
      roomHeight: "standard",
      primaryVisual:
        "Complete source-supported product view, centered, with natural space around its visible outline.",
      direction: {
        shotType: "complete product-only catalogue photograph",
        style: "catalogue",
        angle: "eye_level",
        lens: "50mm",
        depth: "sharp",
        hideFace: false,
      },
    },
    frames: [
      shot(
        "Hero Shot",
        "Complete source-supported product view, centered, with natural space around its visible outline.",
        "A slow straight push-in, retaining the complete known product outline.",
        "The same visible product view appears slightly closer with its proportions unchanged.",
      ),
      shot(
        "Functional Detail",
        "Close-up of one visible functional feature: an existing fastener, pocket, port or source logo.",
        "A restrained focus shift between existing visible details; do not operate unsupported mechanisms.",
        "The chosen feature is clearly readable in the same supported orientation.",
      ),
      shot(
        "Closing Product View",
        "Return to the complete supported product view with a balanced composition.",
        "Hold the product still; no new movement, parts or effects.",
        "A stable final product view with all originally visible details intact.",
      ),
    ],
  },
  {
    id: "pants-studio",
    label: storyboardCatalog["pants-studio"].templateTitle,
    description: "Semua frame dibatasi di bawah pinggang",
    defaults: {
      ratio: "9:16",
      backgroundPresetId: "studio",
      roomHeight: "standard",
      primaryVisual:
        "Waist-down only: show the waistband through the trouser hems or feet, keeping the head, shoulders and upper torso outside the image.",
      direction: {
        shotType:
          "lower-body fashion photograph focused on trousers or skirt, framed from waist to garment hem",
        style: "catalogue",
        angle: "eye_level",
        lens: "50mm",
        depth: "balanced",
        hideFace: true,
      },
    },
    frames: [
      shot(
        "Waist-Down Hero",
        "Waist-down only: show the waistband through the trouser hems or feet where established by the source. Keep the head, chest, shoulders and upper torso outside the image.",
        "A small straight push-in below waist level, preserving the waist-down crop.",
        "A slightly closer waist-to-knee view of the same trousers; no upper body enters the image.",
        "waist_down",
      ),
      shot(
        "Lower-Body Fit",
        "Waist-down only: show the trouser silhouette and a clearly visible side seam, from the same supported viewing angle. The model stands still.",
        "A very small lateral camera move below the waist, only within supported views; otherwise hold the camera.",
        "The visible leg shape and seam remain readable within the waist-down crop.",
        "waist_down",
      ),
      shot(
        "Fabric Drape",
        "Below-waist detail: frame the waistband to knees. One referenced hand gently holds a small, already visible fold of fabric without covering the product detail.",
        "The hand lightly releases the visible fold; no stretching, new layers or revealed lining.",
        "The fabric returns to its natural drape, with every visible body part below waist level.",
        "waist_down",
      ),
      shot(
        "Trouser Texture",
        "Below-waist close-up of a clearly resolved thigh-area fabric detail, stitch or pattern from the source. Do not include the torso or face.",
        "A subtle focus adjustment on the existing fabric surface, without magnifying unresolved texture.",
        "Hold the same clear below-waist fabric detail.",
        "waist_down",
      ),
      shot(
        "Waist-Down Closing Pose",
        "Waist-down only: show the complete known trouser silhouette from waistband to hem or feet. Use a natural stance; keep all upper-body regions outside the crop.",
        "A minimal weight shift, staying within the original supported product angle and crop.",
        "A stable final waist-down view of the trousers; no face, shoulders, chest or upper torso.",
        "waist_down",
      ),
    ],
  },
  {
    id: "pants-full-body",
    label: storyboardCatalog["pants-full-body"].templateTitle,
    description: "Paduan busana → Potongan celana → Bahan → Penutup",
    defaults: {
      ratio: "9:16",
      backgroundPresetId: "sudut-ruangan",
      roomHeight: "standard",
      primaryVisual:
        "Front-facing head-to-toe outfit view making the trousers easy to read alongside the complete outfit.",
      direction: {
        shotType: "full-length front-facing fashion catalogue photograph",
        style: "catalogue",
        angle: "eye_level",
        lens: "50mm",
        depth: "balanced",
        hideFace: false,
      },
    },
    frames: [
      shot(
        "Full-Body Trouser Look",
        "Front-facing head-to-toe view of the same referenced person wearing the approved outfit. Make the trousers easy to read without hiding the rest of the outfit.",
        "A small straight push-in that retains the head and feet within the frame.",
        "The same full-body outfit view, slightly closer, with trouser proportions unchanged.",
        "full_body",
      ),
      shot(
        "Full-Body Fit",
        "Head-to-toe view with a relaxed stance that shows the trouser cut and natural drape from a supported angle.",
        "A restrained weight shift with both feet grounded; do not reveal an unsupported reverse side.",
        "Hold the full-body stance with the trousers clearly visible.",
        "full_body",
      ),
      shot(
        "Trouser Material Detail",
        "Close-up of an existing visible trouser fabric detail, using the same approved outfit and person.",
        "A gentle focus adjustment on source-supported texture only.",
        "Hold the visible fabric detail without inventing fibers, stitching or lining.",
      ),
      shot(
        "Full-Body Closing Look",
        "Head-to-toe front-facing final outfit view, natural confident posture and trousers unobstructed.",
        "Minimal breathing motion and a small pose adjustment.",
        "Hold the same full-body look with the complete outfit visible.",
        "full_body",
      ),
    ],
  },
  {
    id: "glow-up",
    label: storyboardCatalog["glow-up"].templateTitle,
    description:
      "Pakaian tidak serasi → Tutup lensa → Busana pilihan → Penutup",
    defaults: {
      ...FULL_BODY_EDITORIAL_DEFAULTS,
      backgroundPresetId: "ruang-tamu",
      roomHeight: "standard",
      primaryVisual:
        "Head-to-toe view of the referenced person wearing the approved selected-product outfit with neatly arranged hair and a confident stance.",
    },
    frames: [
      {
        ...shot(
          "Awkward Before",
          "BEFORE LOOK: The same referenced person wears deliberately uncoordinated everyday Indonesian at-home clothes: an oversized plain red T-shirt, bright green patterned house shorts and blue flip-flops, with clashing colors and no fashion coordination. Hair is messy just-woke-up bedhead, with uneven tufts and one flattened side; keep the same haircut, hair length and color. Use a slightly slouched, awkward pose and playful expression. Preserve the actual face and body proportions. These generic before clothes are not the selected catalogue products.",
          "A short, restrained awkward sway; keep anatomy natural and the product-facing view supported.",
          "The same person pauses in the same mismatched Indonesian house clothes and messy bedhead, maintaining the awkward before look.",
          "full_body",
        ),
      },
      {
        ...shot(
          "Cover-Lens Transition",
          "The same person in the same mismatched before clothes and messy just-woke-up hair faces the camera. One open palm is already visible, facing the lens.",
          "Move that visible open palm slowly toward the fixed camera until it covers the lens. Keep the before clothes and hairstyle unchanged throughout this clip. Do not show an on-camera clothing transformation or body morph; join the separate after shot in the video editor.",
          "The same palm fully covers the lens; the person and clothes are hidden. This provides an occluded endpoint for joining the separately generated after shot.",
        ),
      },
      shot(
        "Confident Full Look",
        "AFTER LOOK: Head-to-toe view of the same person wearing the approved selected-product outfit from the scene reference, with neatly arranged hair and a poised, confident stance. Preserve the actual face, body proportions, haircut, hair length and color. Match every catalogue garment's fit, colors and construction exactly.",
        "A small controlled weight shift; no large spin or unsupported product view.",
        "Hold a confident full-body pose with the same outfit fully readable.",
        "full_body",
      ),
      shot(
        "Glow-Up Closing Pose",
        "Head-to-toe final view of the same person, confidently presenting the unchanged outfit with a natural expression.",
        "Hold the pose with minimal breathing and a subtle smile.",
        "A stable confident closing look in the approved selected-product outfit with neat hair; do not alter identity, product construction or body shape.",
        "full_body",
      ),
    ],
  },
  {
    id: "reveal",
    label: storyboardCatalog["reveal"].templateTitle,
    description: "Potongan detail → Produk utuh → Pemakaian",
    defaults: {
      ratio: "9:16",
      backgroundPresetId: "panel-kayu",
      roomHeight: "tall",
      primaryVisual:
        "Show the complete product view clearly centered with coherent perspective, light and contact shadows.",
      direction: {
        shotType: "",
        style: "editorial",
        angle: "eye_level",
        lens: "50mm",
        depth: "balanced",
        hideFace: false,
      },
    },
    frames: [
      shot(
        "Detail Teaser",
        "Crop into one clearly visible product detail from the source, leaving the rest outside the image without inventing concealed areas.",
        "A small horizontal move across the existing visible surface.",
        "The same supported detail is visible from a slightly shifted crop.",
      ),
      shot(
        "Product Reveal",
        "Show the complete product view already established by the source references, retaining its real outline and visible construction.",
        "A small pull-back limited to the known product and image boundaries; no invented parts.",
        "The same complete supported product view is centered with natural space around it.",
      ),
      shot(
        "Natural Use",
        "Show a source-supported use or wearing pose with the approved person only if a person reference is supplied. Otherwise retain a product-only presentation.",
        "A small natural interaction using only existing visible features; no unsupported mechanisms or hidden surfaces.",
        "Hold the same supported use pose with the product details unobstructed.",
      ),
    ],
  },
  ...PRODUCT_TEMPLATES,
];

// Saved storyboards can still contain the retired opening shot.
const legacyHoldOpening = shot(
  "Hold the Hero Garment",
  `HOLD INTRO: The same referenced person stands centered facing the fixed camera and presents the first selected hero garment. ${HERO_GARMENT_SUPPORT} Keep the referenced front and identifying details readable through natural folds. The hero garment is held, not worn or duplicated. Wear plain neutral unbranded base clothes. Preserve identity, grooming, background and lighting from the scene reference.`,
  "Maintain visible support at the hanger hook or the hand grip throughout. Allow a tiny hand adjustment and let the fabric settle naturally under gravity. Keep the referenced front readable without stretching or turning the garment.",
  "Keep the garment visibly supported in the same presentation, with its natural drape and the person on the same mark.",
  "full_body", 4, "start_only",
);
const holdTemplate = STORYBOARD_TEMPLATES.find((template) => template.id === "hold-cover-multi-style")!;
const holdFrames = [legacyHoldOpening, ...holdTemplate.frames];
const flatLayFrames = STORYBOARD_TEMPLATES.find((template) => template.id === "flat-lay-zoom")!.frames;
const multiStyleFrames = STORYBOARD_TEMPLATES.find((template) => template.id === "transform-multi-style")!.frames;

export function getStoryboardTemplate(
  id?: string,
): StoryboardTemplate | undefined {
  return id
    ? STORYBOARD_TEMPLATES.find((template) => template.id === id)
    : undefined;
}

function sameFrameShape(
  frame: StoryboardFrame,
  baseline: Pick<
    StoryboardFrame,
    | "title"
    | "visual"
    | "motion"
    | "seconds"
    | "motionPreset"
    | "keyframeMode"
    | "endVisual"
    | "bodyFraming"
  >,
): boolean {
  return (
    frame.title === baseline.title &&
    frame.visual === baseline.visual &&
    frame.motion === baseline.motion &&
    frame.seconds === baseline.seconds &&
    frame.motionPreset === baseline.motionPreset &&
    frame.keyframeMode === baseline.keyframeMode &&
    frame.endVisual === baseline.endVisual &&
    frame.bodyFraming === baseline.bodyFraming &&
    !frame.startImageUrl &&
    !frame.endImageUrl &&
    !frame.openingImage?.imageUrl &&
    !frame.backgroundOverride?.trim() &&
    !frame.backgroundReference &&
    !frame.rearReference &&
    !frame.direction &&
    !frame.roomHeight
  );
}

export function hasCustomizedStoryboardFrames(draft: Storyboard): boolean {
  const baseline =
    getStoryboardTemplate(draft.templateId)?.frames ?? createStoryboard().frames;
  if (draft.frames.length !== baseline.length) return true;
  return draft.frames.some((frame, index) => {
    const resolved = resolveStoryboardFrameBriefs(frame);
    return !sameFrameShape(resolved, baseline[index]!);
  });
}

export function applyStoryboardTemplate(
  draft: Storyboard,
  templateId?: string,
  backgroundPhotos: readonly StoryboardBackgroundPhoto[] = [],
): Partial<Storyboard> {
  if (!templateId) return { templateId: undefined };
  const template = getStoryboardTemplate(templateId);
  if (!template) return { templateId: undefined };
  const primaryShot = resolveStoryboardPrimaryShot(draft);
  const currentDirection =
    primaryShot.direction ?? createStoryboardDirection();
  const frames = template.frames.map((frame) => ({
    ...frame,
    id: crypto.randomUUID(),
    startSource: "derived" as const,
  }));
  const matchedPreset =
    template.defaults.backgroundPresetId && backgroundPhotos.length > 0
      ? (backgroundPhotos.find(
          (photo) => photo.id === template.defaults.backgroundPresetId,
        ) ?? backgroundPhotos[0])
      : undefined;
  const presetId = matchedPreset?.id ?? template.defaults.backgroundPresetId;
  const resolvedRoomHeight =
    matchedPreset?.roomHeight ?? template.defaults.roomHeight;
  return {
    templateId: template.id,
    ...(template.defaults.ratio ? { ratio: template.defaults.ratio } : {}),
    ...(resolvedRoomHeight ? { roomHeight: resolvedRoomHeight } : {}),
    ...(presetId ? { backgroundReference: { presetId } } : {}),
    primaryShot: {
      ...primaryShot,
      ...(template.defaults.primaryVisual
        ? { visual: template.defaults.primaryVisual }
        : {}),
      direction: {
        ...currentDirection,
        ...template.defaults.direction,
      },
    },
    frames,
  };
}

export function isFlatLayPairFrame(
  frame: Pick<StoryboardFrame, "visual">,
  templateId?: string,
): boolean {
  return (
    templateId === "flat-lay-zoom" ||
    flatLayFrames.some((stock) => stock.visual === frame.visual)
  );
}

export function storyboardTemplateScalePrompt(
  frame: Pick<StoryboardFrame, "visual" | "bodyFraming">,
  templateId?: string,
): string {
  if (
    frame.bodyFraming !== "full_body" ||
    !(
      templateId === "hold-cover-multi-style" ||
      templateId === "transform-multi-style" ||
      isFlatLayPairFrame(frame, templateId) ||
      holdFrames.some((stock) => stock.visual === frame.visual) ||
      multiStyleFrames.some((stock) => stock.visual === frame.visual)
    )
  )
    return "";
  return "FULL-BODY SCALE LOCK: Use the same full-body reference image as the scale anchor for every look. If the reference is cropped, use the separately supplied approved full-body SCALE REFERENCE from this same scene. Keep the same camera height, distance, focal length, crop and floor line. Place the feet on the same floor mark and match the anchor's head-to-sole height as a fraction of frame height in a neutral standing pose. Preserve the person's actual proportions. Allow natural changes from bent knees, hairstyle and shoes; do not zoom or rescale the person to compensate. Use the background only for scene geometry, never to infer a new subject size.";
}
const legacyCoverVisual = `HOLD INTRO TRANSITION: The same person in the same neutral base clothes presents the same first selected hero garment with one hand. Match the support shown in the opening when that image is supplied. ${HERO_GARMENT_SUPPORT} The free hand is already raised, open palm facing the lens. Match the previous shot's centered mark, fixed camera, background and light. The garment is held, not worn or duplicated.`;

/** Presentation exceptions match exact stock briefs only: held/worn hero styling or mismatched Before clothing.
 * There is no saved clothing mode, and unrelated/custom frames never inherit them.
 */
export function storyboardTemplateWardrobePrompt(
  frame: Pick<StoryboardFrame, "visual">,
): string {
  const holdFrameIndex = holdFrames.findIndex((stock) => stock.visual === frame.visual);
  if (holdFrameIndex >= 0) {
    const priority = "HERO PRESENTATION PRIORITY: The first selected PRODUCT is the hero garment; its references remain authoritative in every shot. Follow this shot's explicit held-versus-worn presentation. Only generic unbranded secondary garments may vary as described. Never redesign, recolor or replace the hero product. Preserve person identity and shared scene. The initial reference outfit does not override these explicit presentation and secondary styling directions.";
    return holdFrameIndex < 2
      ? `${priority} While presenting the held garment, the person wears simple, everyday at-home clothes in neutral colors, such as a plain relaxed T-shirt with comfortable lounge pants or shorts that respect their established coverage. Keep the same home outfit through the lens-cover transition. Keep the styling casual and unstyled.`
      : priority;
  }
  if (multiStyleFrames.slice(1).some((stock) => stock.visual === frame.visual) ||
      flatLayFrames.some((stock) => stock.keyframeMode === "start_only" && stock.visual === frame.visual))
    return "HERO STYLING PRIORITY: Use the first selected PRODUCT as the hero and preserve it exactly. Vary only generic unbranded secondary pieces as directed for this look. Keep the scene reference's identity and environment while following this shot's secondary styling.";
  const glowUpOpenings =
    STORYBOARD_TEMPLATES.find((template) => template.id === "glow-up")?.frames.slice(0, 2) ?? [];
  const multiStyleOpenings = multiStyleFrames.slice(0, 1);
  const openings = [...glowUpOpenings, ...multiStyleOpenings];
  if (!openings.some((opening) => opening.visual === frame.visual)) return "";
  return "WARDROBE EXCEPTION — BEFORE LOOK ONLY: Follow this frame's explicit mismatched casual clothing, reading glasses, messy hair, and candid at-home grooming brief instead of the approved reference outfit. The before clothes are generic, unbranded non-catalogue clothing, not altered versions of the selected products. Keep the same person, face, body proportions, haircut, hair length and color. Only clothing choice, glasses, color coordination, hair arrangement, and natural unstyled before grooming may differ. The selected PRODUCT references remain authoritative for AFTER frames only.";
}

export function isBeforeLookTemplateFrame(
  frame: Pick<StoryboardFrame, "visual">,
): boolean {
  return storyboardTemplateWardrobePrompt(frame).startsWith(
    "WARDROBE EXCEPTION",
  );
}

export function storyboardTemplateSheetPrompt(
  frames: ReadonlyArray<Pick<StoryboardFrame, "visual" | "openingImage">>,
  templateId?: string,
): string {
  if (
    templateId === "hold-cover-multi-style" ||
    frames.some((frame) => holdFrames.some((stock) => stock.visual === frame.visual))
  )
    return "HERO PRESENTATION PRIORITY: Follow each shot's explicit held-versus-worn presentation and secondary styling. The first selected hero garment remains identical; only generic secondary pieces may vary. Keep person identity, scene, camera and lighting consistent. Generate looks separately and join the reveal after full lens coverage in the video editor.";
  if (
    frames.some(
      (frame) => frame.openingImage && isFlatLayPairFrame(frame, templateId),
    )
  )
    return "FLAT LAY REVEALS: Show the worn look in each panel. Match that look's separate flat-lay reference when supplied. Keep the same hero product across the looks and vary the secondary styling as described.";
  if (frames.some((frame) => isFlatLayPairFrame(frame, templateId)))
    return "FLAT LAY PAIRS: For each look number, show the exact same outfit in its overhead flat lay and its worn reveal. Match the hero product, secondary pieces, colors and footwear within each pair. Vary the styling between different look numbers only. Flat-lay panels contain clothing and footwear only, with no model or body parts.";
  return frames.some((frame) => isBeforeLookTemplateFrame(frame))
    ? "BEFORE / AFTER EXCEPTION — BEFORE TO AFTER TRANSFORMATION: Opening Before shots use their explicitly described mismatched casual clothes and natural unstyled look. Keep the person's identity and shared scene. After shots preserve the approved catalogue products and follow any explicit secondary styling in the shot brief."
    : "";
}

/** Translate only known stock values; custom instructions remain user-owned. */
export function resolveStoryboardFrameBriefs<
  T extends Pick<StoryboardFrame, "title" | "visual" | "endVisual"> &
    Partial<Pick<StoryboardFrame, "motion">>,
>(frame: T): T {
  const result = { ...frame };
  if (frame.visual === legacyCoverVisual) {
    result.visual = holdTemplate.frames[0].visual;
    return result;
  }
  const legacyLook = LEGACY_MULTI_STYLE_LOOKS.find((look) => look.visual === frame.visual);
  if (legacyLook) {
    const replacementFrames = STORYBOARD_TEMPLATES.find(
      (template) => template.id === legacyLook.id,
    )?.frames;
    const replacement = (legacyLook.id === holdTemplate.id ? holdFrames : replacementFrames)?.[legacyLook.index];
    if (replacement) {
      result.visual = replacement.visual;
      if (frame.title === legacyLook.title) result.title = replacement.title;
      return result;
    }
  }
  for (const oldTemplate of LEGACY_STORYBOARD_TEMPLATES) {
    const current = STORYBOARD_TEMPLATES.find(
      (template) => template.id === oldTemplate.id,
    );
    if (!current) continue;
    for (const [index, oldFrame] of oldTemplate.frames.entries()) {
      const replacement = (current.id === holdTemplate.id ? holdFrames : current.frames)[index];
      if (!replacement) continue;
      const isStock = ["visual", "endVisual"].some((field) => {
        const key = field as "visual" | "endVisual";
        return (
          frame[key] === oldFrame[key] ||
          frame[key] === neutralTemplateText(oldFrame[key])
        );
      });
      if (!isStock) continue;
      for (const field of ["title", "visual", "endVisual"] as const) {
        if (
          frame[field] === oldFrame[field] ||
          frame[field] === neutralTemplateText(oldFrame[field])
        )
          result[field] = replacement[field];
      }
      if (oldFrame.motion && frame.motion === oldFrame.motion)
        result.motion = replacement.motion;
      return result;
    }
  }
  return result;
}
