import {
  isDisplayForm,
  type ProductType,
  type ProductPresentation,
} from "@evetry/core/product-presentation";

/** Physical styling directions belong to the product, not to a universal garment template. */
export const PRODUCT_PHOTO_DIRECTIONS: Record<
  Exclude<ProductType, "auto">,
  string
> = {
  top: "Retain the actual neckline, shoulder slope, sleeve attachment and hem. Fabric should fall with its own weight, with soft compression at support points and relaxed sleeves; never create an inflated chest, rigid T-shaped arms or perfectly flat fabric.",
  bottom:
    "Preserve the actual waistband width, rise, crotch construction, pockets and complete hems. Trousers need distinct legs with believable inner-leg separation and gentle gravity-driven creases; a skirt remains one continuous skirt silhouette with its original pleats, never a pair of trouser legs.",
  outerwear:
    "Respect the jacket's actual weight and structure: supported shoulders, dimensional sleeves, natural lapel roll, closure thickness and an unforced hem. Preserve padding only if present; avoid balloon sleeves, cardboard-flat panels or an invented inner shirt.",
  dress:
    "Preserve the source dress's neckline or straps, bodice, waist and full skirt length. Let the original fabric weight govern folds and hem pooling only where the source length permits; do not create a cinched waist, fuller skirt or invented lining.",
  hijab:
    "Preserve the actual hijab construction, opacity, edge treatment and pattern scale. A rectangular scarf, square scarf and instant hijab must retain their own construction: do not flatten a sewn face opening into a rectangle, add a face, or invent an unseen full textile pattern. Use broad soft support and gravity-driven drape rather than sharp clamps.",
  shoes:
    "Keep the original last, toe-box volume, tongue, heel counter, lacing and sole profile. Rest each source shoe on its actual sole with believable contact; keep left/right identity and natural spacing of an established pair. Do not make one shoe a mirrored copy of the other or show an unsupported sole angle.",
  bag: "Retain the bag's actual volume and panel stiffness. Handles, chain and straps should hang with their real weight and attachment points; a soft bag may settle naturally while a structured bag keeps its shape. Do not inflate the body, float a strap or invent stuffing, contents or compartments.",
  headwear:
    "Maintain the crown's original volume, brim curve, seams and closure. Let the hat rest on an appropriate stable brim/base or on the explicitly chosen display head; do not collapse its crown, sharpen a soft brim or add hair.",
  accessory:
    "Let the original accessory construction dictate support: a chain hangs in a natural catenary, a rigid bracelet retains its curve, a ring rests on a stable contact point, and eyewear keeps its original hinge and lens geometry. Do not force every accessory onto a necklace bust or invent a clasp.",
  phone_case:
    "Preserve the case's real shell thickness, button relief, camera opening and port cutouts. Show its selected inner or outer face with natural edge perspective and a stable resting position; never fill a cutout, invent lining, or introduce a phone unless the installation presentation was explicitly selected.",
  powerbank:
    "Treat the powerbank as a solid enclosure of its actual thickness and corner radius. Use a stable broad-face resting position or the explicitly selected supported lean; preserve exact port recesses, control buttons and source indicator appearance. No glowing invented display, floating slab or unsupported vertical balancing.",
  charger:
    "Keep the original plug blades, enclosure, port spacing and molded seams at their true relative scale. Rest it on a physically stable face with correct blade direction; no bent plugs, extra adapters, impossible sockets or fabricated electrical markings.",
  cable:
    "Show the original cable with realistic gravity, bend radius and jacket stiffness. Loose coils must have continuous, traceable routing and credible crossings; preserve both actual connector ends, strain relief and relative cable thickness without knots, kinks or changed length.",
  phone:
    "Preserve the exact chassis thickness, camera protrusion, lens placement and button positions. A flat phone makes contact through its actual back/camera geometry; a leaned phone needs credible support. Preserve source screen content and restrained glass reflections without invented apps or a new lock screen.",
  audio:
    "Identify the source audio product's actual construction before placing it: preserve its original enclosure, controls, grille and connectors. Use stable real contact or its established mounting points; do not give a speaker headphone parts or invent a charging case.",
  wearable:
    "Keep the source dial or screen, case thickness, strap curvature and clasp intact. Let the strap form a relaxed source-consistent arc or lie naturally according to its real stiffness; do not stretch it into a perfect circle, invent health readings or add a wrist.",
  computer:
    "Preserve the actual computing device's chassis, ventilation, connectors and native working orientation. Use its real base or feet for stable contact, preserve source screen content if any, and never add a laptop hinge, keyboard or screen to a peripheral that has none.",
  camera:
    "Keep the original camera body, grip, mounted lens, barrel alignment and strap lugs. Rest it on a stable base or the explicitly selected source-compatible support; keep glass reflections optically plausible and do not invent a lens, opened sensor cavity or camera setting.",
  electronics:
    "Use the exact source enclosure, real operating orientation and actual feet/base or mounting points. Preserve its thickness, controls, ventilation and connector geometry with restrained material reflections; never assume a screen, battery door or detachable component exists.",
  tumbler:
    "Preserve the actual vessel taper, rim thickness, base, lid, handle and drinking opening. Let the vessel rest on its true base or a stable selected side; keep handles and straws attached only at established points, with plausible gravity and contact. Do not add condensation, steam or liquid that the sources do not establish.",
  kitchenware:
    "Respect the actual utensil's material, working shape, handle joints, base and rim thickness. Use a stable functional orientation with realistic balance and reflections; do not add a lid to an open dish, collapse a pan, or imply heat, food or cooking results absent from the source.",
  furniture:
    "Ground the actual furniture through all load-bearing feet or its established base. Preserve joinery, seat/cushion compression, proportions and real upholstery drape, with coherent floor contact. No floating legs, warped perspective or invented cushions, occupants or wall fixings.",
  home: "Identify the actual household object's supporting base, functional orientation and material. Use physically stable contact and preserve real openings, joints and finishes; do not animate it, invent electrical functions or decorate it with unrelated household props.",
  skincare:
    "Keep the actual bottle/tube shape, closure, label wrap, pump/nozzle and material translucency. A bottle rests on its real base; a soft tube keeps natural seal and shoulder geometry. Preserve existing fill appearance and print without adding skin, a serum drop, cosmetic result or ingredient claim.",
  cosmetics:
    "Preserve the exact case, cap, applicator and source cosmetic color. Keep opening angles and removable components physically credible and source-established; distinguish glossy packaging from the actual cosmetic texture. No invented swatch, reshaped lipstick bullet or added powder spill.",
  fragrance:
    "Preserve bottle wall thickness, source liquid level, atomizer, cap fit and label position. Use controlled glass refraction and gentle specular highlights while retaining true color and edge shape. Do not add mist, droplets, liquid, scent ingredients or a luxury pedestal unless selected.",
  food: "Preserve the source food's real portions, texture, shape and packaging. Support it naturally on an appropriate plain surface without levitation or synthetic identical repetition. Add no garnish, cut surface, steam, pouring liquid or ingredient absent from the references.",
  packaging:
    "Preserve exact carton folds, board thickness, seals, printed panels and flap construction. Let the package rest on its actual base with small realistic crease and edge shadows; do not invent inner contents, new print, impossible folds or seamless CGI corners.",
  toy: "Preserve the actual figure/toy's proportions, articulation, material seams and included components. Let weight fall through real feet, wheels or contact surfaces; keep only source-supported joint positions and avoid converting a sculpted toy into a living character.",
  tools:
    "Preserve the actual working head, handle, grip texture, joints and attachments. Arrange it with stable balance and credible weight, keeping sharp edges and metal reflections realistic. Do not invent powered operation, accessories, debris, sparks or a result of use.",
  sport:
    "Preserve the source equipment's true size, material tension, grip and construction. Arrange it with natural weight and stable contact; a flexible mat or textile bends differently from a rigid racket or weight. Invent no athlete, performance claims or extra equipment.",
  stationery:
    "Preserve the actual stationery item's working shape, edge thickness, binding or tip as applicable. Use natural table contact and mild material-specific shadows; do not give every item book pages, add handwriting or invent missing caps.",
  other:
    "Infer support and resting orientation from the actual source geometry and material. Keep the demonstrated product identity and a physically stable arrangement; if its mechanism or hidden side is not established, preserve the demonstrated view rather than applying a garment, bottle or device template.",
  laptop:
    "Preserve the laptop's actual base, keyboard deck, screen thickness and hinge axis. An open screen must rotate around that real hinge within its supported range, while the base rests on its actual feet. Retain source screen content and believable keyboard/glass reflections; do not enlarge the display or float the lid.",
  monitor:
    "Ground the monitor/TV on its actual stand or an explicitly selected source-established mount. Preserve panel thickness, stand-to-panel attachment, bezel proportions and screen content, with mild glass reflections. Do not add a keyboard, laptop hinge or an invented mounting bracket.",
  keyboard:
    "Lay the actual keyboard on its real underside/feet with its original typing angle. Preserve key profiles, keycap legends, spacing, cable or connector and enclosure height. Do not add screen controls, change the layout or produce perfectly flat painted-on keys.",
  mouse:
    "Rest the source mouse on its actual underside, preserving grip curvature, button split lines, wheel, side buttons and any established cable. Use gentle shell highlights that reveal its real shape; no floating mouse, invented LEDs or visible unsupported underside sensors.",
  headphones:
    "Preserve the real headband arc, earcup rotation, pad compression and cable routing. Use a stable folded/resting position only if its joints support it, or the explicitly selected stand; avoid intersecting earcups, stretched headbands and invented hinges.",
  earbuds:
    "Keep actual left/right earbuds, stem/tip shape and charging-case geometry distinct. An open case must use its true hinge and source-established cradle positions; separate earbuds must rest naturally. Never invent charging contacts, LEDs, extra tips or a missing mate.",
  speaker:
    "Rest the speaker on its actual base/feet in its source-supported operating orientation. Preserve enclosure volume, grille pattern, ports and controls; use realistic grille depth and restrained material reflections. No ear pads, headphone band or illustrated sound waves.",
  microphone:
    "Keep the exact grille, capsule enclosure, control positions and connector. Rest it safely on its real flat area or the explicitly selected compatible mount; preserve cable weight and mount alignment. Do not invent a stand, shock mount, boom arm or glowing recording indicator.",
  lens: "Preserve lens barrel length, ring profiles, actual glass depth, mount and original markings. Rest it on a stable side or its source-established capped base; let optical reflections follow curved glass. Do not expose an unsupported rear mount, invent lens elements or attach a new camera.",
  book: "Preserve the original binding, spine width, page-block thickness, cover corners and exact print. Open pages must curve naturally from the actual spine with plausible paper thickness; a closed book rests with realistic edge contact. Never invent page content, duplicate typography or create rigid floating pages.",
  pen: "Preserve the actual barrel, grip, tip, clip and cap fit. Rest the writing tool with credible contact and prevent unsupported rolling/levitation; a removed cap must be genuinely detachable. Add no ink marks, handwriting, replacement nib or imagined mechanism.",
  plate:
    "Preserve the dish's rim profile, depth, foot ring and glaze. Rest it naturally on its actual foot/base; stacked or nested dishes must fit physically without intersecting ceramic. Do not add a lid, food, cutlery or a printed inner pattern absent from source.",
  cutlery:
    "Preserve actual utensil length, handle section, tine count, bowl curvature or blade shape. Let metal rest at real contact points with restrained lengthwise reflections; avoid melted edges, impossible fork geometry and added food.",
  storage_container:
    "Preserve the original wall thickness, rim, seal, clips and lid fit. A detached lid must align with its real attachment method and rest at believable scale; nested containers need actual geometric clearance. Invent no compartment, contents, leakproof behavior or capacity markings.",
  small_appliance:
    "Ground the actual appliance on its real feet/base and preserve the true control panel, power lead, lid/door and removable parts. Keep ventilation and working surfaces physically credible. Do not open sealed housings or add steam, ingredients, cables or operating results absent from source.",
};

const AUTOMATIC_SUPPORT: Partial<Record<Exclude<ProductType, "auto">, string>> =
  {
    top: "Use a correctly sized gently curved shoulder hanger supporting the actual shoulder seams, with rounded tips and relaxed sleeves.",
    outerwear:
      "Use a broad contoured coat hanger supporting the source shoulder width and jacket weight, with natural lapel and sleeve volume.",
    dress:
      "Use a suitable dress hanger supporting the actual shoulders or existing straps, leaving the original skirt and hem to fall freely.",
    bottom:
      "Use a minimal padded waistband clip hanger supporting the actual waist at balanced points. Preserve the real rise and let the complete trousers or skirt hang naturally, without inventing a split in a skirt.",
    hijab:
      "Use a smooth broad scarf bar or rounded scarf ring appropriate to the actual construction. Preserve soft gravity-driven drape, the source edges and any sewn face opening; no shirt-shaped shoulder hanger or sharp clamping.",
  };

export function productPhotoDisplayDirection(
  type: Exclude<ProductType, "auto">,
  value: ProductPresentation,
): string {
  const flexible = ["top", "bottom", "outerwear", "dress", "hijab"].includes(
    type,
  );
  const treatment = [
    `CATEGORY-SPECIFIC PHYSICAL STYLING (${type}): ${PRODUCT_PHOTO_DIRECTIONS[type]}`,
    value.presentation === "as_reference" &&
      `Keep the source arrangement only when it is already a physically plausible product-only display. If the source is worn or held by a person, remove that person. ${AUTOMATIC_SUPPORT[type] ?? "Use the actual stable base or contact surfaces appropriate to the source product geometry, with a discreet neutral support only if physically necessary."} Never preserve a human silhouette as a ghost mannequin or introduce a display form unless explicitly selected.`,
    ["folded", "rolled", "draped"].includes(value.presentation) &&
      "Honor the explicitly selected folded, rolled or draped presentation. Do not unfold it or replace it with a hanger. Keep source-identifying exposed details and the complete arranged object inside the frame; do not invent concealed patterns.",
    value.presentation === "flat_lay" &&
      (flexible
        ? "Lay the textile with relaxed natural settling, slight material-appropriate ripples and credible seam thickness. Never stretch every edge into a perfect rectangle or pin sleeves into a rigid T. For a top-down shot keep the camera plane parallel to the surface."
        : "Flat lay means resting the actual rigid product on a surface, not flattening its three-dimensional volume. Preserve thickness and the real base/edge contact; for a top-down shot use a camera plane parallel to the surface."),
    isDisplayForm(value.presentation) &&
      "The selected retail display fixture is an allowed styling support. Fit the support to the original garment/accessory, not the garment to a fantasy body. Show natural contact, ease and gravity at supported and unsupported areas; the fixture remains unmistakably inanimate and subordinate to the merchandise.",
    value.presentation === "hanger" &&
      "Suspend the hanger from one credible hook/support point with a vertical load path. Product weight must settle below its actual support points. Preserve small natural asymmetry, cloth thickness and relaxed folds; do not make the hanger, sleeves or hems float.",
    value.quantity > 1 &&
      "For multiple units, vary tiny resting/cloth details naturally without changing variants or the exact requested count. Every unit needs real contact or a believable support path; stacked items compress/occlude only as their actual material permits.",
    "PHOTOGRAPHIC REALISM: Use a large diffused key light and restrained fill, consistent light direction, realistic lens perspective and a neutral white balance. Preserve material-specific highlights, microtexture, edge softness and small natural irregularities. No plastic CGI finish, waxy fabric, excessive sharpening, artificial symmetry, fake blur or floating cutout appearance. Texture and product identity take priority over cosmetic perfection.",
  ];
  return treatment.filter(Boolean).join("\n\n");
}
