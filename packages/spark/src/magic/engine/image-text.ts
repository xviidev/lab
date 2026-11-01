export const ENGLISH_IMAGE_TEXT_RULES =
  "NEW ON-IMAGE TEXT: English only. Do not print Indonesian instructions, frame titles, metadata or interface labels on the image. If requested copy is supplied in another language, render its meaning in natural English. When no added copy is requested, add no text, captions or watermark. Preserve original product branding, logos and source lettering faithfully; do not translate or redesign existing marks.";

export function withEnglishImageText(prompt: string): string {
  const parameters = prompt.match(/\n\n--ar [\d:]+$/)?.[0] ?? "";
  const content = parameters ? prompt.slice(0, -parameters.length) : prompt;
  return `${content}\n\n${ENGLISH_IMAGE_TEXT_RULES}${parameters}`;
}
