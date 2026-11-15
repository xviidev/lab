import {
  createStoryboardDirection,
  createStoryboardProductStyle,
  type StoryboardPrimaryShot,
} from "@evetry/core/storyboard";
import type { CuratedProduct } from "@evetry/core/types";
import { getComposition } from "../visual-options";
import { productPresentationPrompt } from "../shared/product-presentation-prompt";
import { ENGLISH_IMAGE_TEXT_RULES } from "../engine/image-text";

export function frameDirectionPrompt(
  frame: StoryboardPrimaryShot & { title?: string },
  products: CuratedProduct[],
  productIds: string[],
  lockEnvironment = false,
  sharedScene = false,
  templateWardrobePrompt = "",
  hasModel = true,
) {
  const isBeforeLook = templateWardrobePrompt.startsWith("WARDROBE EXCEPTION");
  const isSheetPanel = lockEnvironment && sharedScene;
  const isKeyframe = lockEnvironment && !sharedScene;
  const direction = frame.direction ?? createStoryboardDirection();
  const shot = getComposition(direction.shotType);
  const pose =
    direction.hideFace || (shot && shot.coverage !== "full")
      ? direction.pose.replace(/\bfull-body\b/gi, "").replace(/\s{2,}/g, " ").trim()
      : direction.pose;
  const visibleIds = productIds.filter(
    (id) =>
      direction.productStyles.find((style) => style.productId === id)
        ?.inFrame !== false,
  );
  if (!isBeforeLook && !visibleIds.length)
    throw new Error(`Adegan ${frame.title}: tampilkan sedikitnya satu produk.`);
  if (
    !isBeforeLook &&
    frame.focusProductId &&
    !visibleIds.includes(frame.focusProductId)
  )
    throw new Error(
      `Adegan ${frame.title}: produk fokus harus termasuk dalam gambar.`,
    );
  if (direction.textMode === "english" && !direction.textContent.trim())
    throw new Error(
      `Adegan ${frame.title}: isi teks bahasa Inggris atau pilih Tanpa teks.`,
    );
  const camera = {
    eye_level: "eye-level perspective with natural proportions",
    low: "modest low camera angle; avoid exaggerated perspective",
    high: "slightly elevated camera angle; preserve realistic proportions",
    overhead: "overhead top-down view; do not expose unsupported surfaces",
    detail_level:
      "camera level with the selected detail, minimizing perspective distortion",
  }[direction.angle];
  const depth = {
    sharp: "deep focus, all requested visible product details sharp",
    balanced: sharedScene
      ? "keep the selected product details clear"
      : lockEnvironment
        ? "keep subject details clear; inherit background focus from the scene reference"
        : "balanced depth of field, subject clear and background softly separated",
    shallow:
      "shallow depth of field, keep the chosen product detail sharply focused",
  }[direction.depth];
  const style = {
    catalogue: "accurate premium catalogue photography, restrained retouching",
    editorial: "photorealistic product editorial with controlled contrast",
    lifestyle:
      "natural candid lifestyle photography without invented props or claims",
    macro:
      "photorealistic close-up material photography, no fabricated texture",
  }[direction.style];
  const productInstructions = isBeforeLook
    ? ""
    : productIds
        .map((id, index) =>
          productPresentationPrompt(
            direction.productStyles.find((item) => item.productId === id) ??
              createStoryboardProductStyle(id),
            products.find((product) => product.id === id)!,
            index,
            "scene",
            isKeyframe,
          ),
        )
        .join("\n\n");
  const modelContext = !hasModel
    ? "Model mode: no fixed lab model reference is attached; preserve a separately supplied person if provided in the destination app, otherwise present products cleanly without inventing people or mannequins."
    : "";
  const text =
    direction.textMode === "english"
      ? `Requested added copy: ${JSON.stringify(direction.textContent)}. Render this copy in natural English only. Placement: ${direction.textPosition.replaceAll("_", " ")}; typography: ${direction.typography.replaceAll("_", " ")}. Keep it legible inside safe margins, at most two short lines, away from the product, face and source branding. Preserve identical wording, typography and placement in both start and end frames of this shot.`
      : "NO ADDED ON-IMAGE TEXT. No captions, frame numbers, labels, watermarks or decorative lettering.";
  return [
    isSheetPanel
      ? ""
      : templateWardrobePrompt ||
          (!isKeyframe && "FRAME DIRECTION PRIORITY: product photo fidelity and identity first; the selected crop/visibility second; creative pose and camera suggestions third. A model reference does not require showing the face or whole body."),
    isKeyframe && !hasModel
      ? "Preserve a supplied person or hand identity within the crop. Without a supporting photo, use a product-only display."
      : isSheetPanel ? "" : modelContext,
    `Photographic style: ${style}. Camera: ${camera}. Lens look: ${direction.lens.replace("_", " ")}, realistic optics without wide-angle stretching. Focus: ${depth}.`,
    direction.shotType
      ? `Framing: ${direction.shotType}. ${shot?.framing ?? "Follow the requested crop."} ${shot?.poseDirection ?? ""}`
      : isSheetPanel
        ? ""
        : "Framing: keep the selected visible products clearly readable; leave natural safe margins.",
    pose &&
      `Pose intent: ${pose}.${isKeyframe ? "" : " The crop takes precedence: never widen the frame or introduce a full body/face to satisfy pose instructions. Without a separately supplied person, interpret this only as product arrangement."}`,
    direction.hideFace &&
      "Keep the face and head outside the frame; never add a face just to establish identity.",
    !lockEnvironment &&
      direction.lighting &&
      `Per-frame lighting override: ${direction.lighting}. Preserve true product colors and consistent light direction unless this shot explicitly changes the setup.`,
    isSheetPanel ? "" : productInstructions,
    `Avoid: distorted anatomy, duplicated products, altered logos, melted textures, redesigned clothes, invented accessories, unintended crop${sharedScene ? "" : ", conflicting light directions"}${direction.negative.trim() ? `; ${direction.negative}` : ""}.`,
    isSheetPanel || direction.textMode !== "english"
      ? ""
      : ENGLISH_IMAGE_TEXT_RULES,
    (!isKeyframe || direction.textMode === "english") && text,
  ]
    .filter(Boolean)
    .join("\n\n");
}
