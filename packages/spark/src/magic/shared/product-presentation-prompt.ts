import {
  productDirectionType,
  isDisplayForm,
  normalizeProductPresentation,
  presentationOptions,
  presentationCapabilities,
  detailOptions,
  PRODUCT_DISPLAY_FIELDS,
  PRODUCT_LAYOUTS,
  type ProductPresentation,
  type PresentationProduct,
} from "@evetry/core/product-presentation";

export function productPresentationPrompt(
  saved: ProductPresentation,
  product: PresentationProduct,
  index: number,
  mode: "scene" | "standalone" = "scene",
  compactKeyframe = false,
) {
  const setting = normalizeProductPresentation(saved, product, mode);
  if (!setting.inFrame)
    return `PRODUCT ${index + 1}: OUTSIDE THIS FRAME. Do not show it or widen the crop to include it. Its catalogue entry is context only.`;
  const type = productDirectionType(product, setting.productType);
  const capabilities = presentationCapabilities(
    type,
    setting.presentation,
    mode,
  );
  const presentation = presentationOptions(type, mode).find(
    (item) => item.value === setting.presentation,
  )!;
  const supportedDetails = setting.visibleDetails.filter((detail) =>
    detailOptions(type).some((option) => option.value === detail),
  );
  return [
    compactKeyframe
      ? `PRODUCT ${index + 1}. Quantity: ${setting.quantity} catalogue unit(s), counting a source pair as one.`
      : `PRODUCT ${index + 1} (${type}): included within the selected crop. Quantity: ${setting.quantity} source-consistent product unit(s), including a source pair as one unit when applicable. Add no unrequested duplicates.`,
    compactKeyframe && setting.presentation === "as_reference" &&
      (setting.layout === "as_reference" || setting.quantity === 1) &&
      "Follow the source arrangement where compatible with the requested composition.",
    compactKeyframe
      ? setting.presentation !== "as_reference" && `Presentation: ${presentation.instruction}`
      : `Presentation: ${setting.layout !== "as_reference" && setting.quantity > 1 && setting.presentation === "as_reference" ? "Follow the explicitly selected product-only group layout; the references establish product identity and construction, not a conflicting wearable arrangement." : presentation.instruction} ${mode === "standalone" ? (isDisplayForm(setting.presentation) ? "Display the product on the explicitly selected inanimate retail form only; remove all living people, faces and human skin from the source. The form is a styling fixture, never a human model." : "This is a product-only photograph; remove all people and body parts even if present in the source.") : "Human interaction requires a supplied person/hand reference; otherwise use a product-only display. Reference identity never forces a face or full body into the frame."}`,
    capabilities.grouping &&
      setting.quantity > 1 &&
      setting.layout !== "as_reference" &&
      `Group layout: ${PRODUCT_LAYOUTS.find((option) => option.value === setting.layout)!.instruction} Use exactly ${setting.quantity} unit(s) of this selected product. A documented set and a source pair remain one catalogue unit; do not mix variants or add unrelated merchandise.`,
    capabilities.grouping &&
      setting.quantity > 1 &&
      `Spacing: ${setting.spacing}. Preserve each unit's identity and source-supported visible surfaces.`,
    ...PRODUCT_DISPLAY_FIELDS.filter((field) => capabilities[field.key]).map(
      (field) =>
        field.options.find((option) => option.value === setting[field.key])
          ?.instruction,
    ),
    setting.wearing && `Use / interaction: ${setting.wearing}`,
    setting.orientation !== "as_reference" &&
      `Product viewing angle: ${setting.orientation.replaceAll("_", " ")}. Show this view only when source photos establish it; never synthesize an unseen side.`,
    capabilities.sleeves && setting.sleeves !== "as_reference"
      ? setting.sleeves === "rolled"
        ? "Roll the existing sleeves naturally only if their length and construction support it. Do not turn short sleeves into long sleeves."
        : "Keep the original sleeves extended naturally; preserve their actual source length and cuffs."
      : "",
    capabilities.fastening &&
      setting.fastening !== "as_reference" &&
      `Fastening: ${setting.fastening}, using existing visible buttons/zippers/closures only. Do not invent fastenings, lining or underlayers.`,
    capabilities.deviceState &&
      setting.deviceState !== "as_reference" &&
      `Device state: ${setting.deviceState}. Use only reference-established screen content, LED states and functions. Invent no display reading, app, UI, capacity, wattage, rating or performance claim.`,
    capabilities.connection &&
      setting.connection !== "as_reference" &&
      `Connection: ${setting.connection}. Use only matching connectors, cables and devices actually established by the sources. No invented accessories, impossible cable routes or compatibility claims.`,
    capabilities.lidState &&
      setting.lidState !== "as_reference" &&
      `Lid/cap: ${setting.lidState === "detached" ? "detached and placed beside the product, only if actually removable" : setting.lidState}. Preserve the original closure and only show an interior, thread or mechanism established by references.`,
    capabilities.contentState &&
      setting.contentState !== "as_reference" &&
      `Contents: ${setting.contentState}. Only show source-established contents and amounts. Do not invent ingredients, liquid type, capacity, thermal behavior or leakproof claims.`,
    supportedDetails.length
      ? `Prioritize these visible details: ${supportedDetails.join(", ")}.${compactKeyframe ? "" : " Only show features and angles actually supported by the attached product photos; never fabricate missing sides, ports, cutouts, controls, seams or material properties."}`
      : !compactKeyframe && "Preserve source-visible details within the chosen crop.",
    setting.note && `Product-specific creative direction: ${setting.note}`,
    !compactKeyframe && "Preserve exact product geometry, color, proportions, construction, labels and source branding. Product photos and supplied facts take precedence over generic use presets.",
  ]
    .filter(Boolean)
    .join("\n");
}
