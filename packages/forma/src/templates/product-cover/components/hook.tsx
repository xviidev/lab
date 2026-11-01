import { formattedText } from '../../formatted-text';
import type { TemplateComponent, MeasureTextFn } from '../../template-context';

export function layoutProductHook(text: string, accent: string, measure: MeasureTextFn) {
  // Measure the complete hook before fitting it into the lower part of the cover.
  // The baseline stays fixed for short hooks and explicit line breaks alike.
  for (let size = 82; size >= 42; size -= 2) {
    const result = formattedText({ text, formats: ['highlight'], x: 100, y: 0,
      width: 880, height: 100_000, fontSize: size, fontFamily: 'Bricolage Grotesque Variable',
      fontWeight: '700', lineHeight: 1.08, fill: '#ffffff', highlightFill: accent, measure });
    if (result.type !== 'RichText') continue;
    const height = Math.max(0, ...result.spans.map(span => span.y + size * 1.08));
    if (height <= 428) return { ...result,
      spans: result.spans.map(span => ({ ...span, y: span.y + 1184 - height })) };
  }
  return formattedText({ text, formats: ['highlight'], x: 100, y: 756, width: 880, height: 428,
    fontSize: 42, fontFamily: 'Bricolage Grotesque Variable', fontWeight: '700', lineHeight: 1.08,
    fill: '#ffffff', highlightFill: accent, measure, verticalAlign: 'bottom' });
}

const hook: TemplateComponent = ({ page, measure }) => [layoutProductHook(page.title, page.highlightColor, measure)];
export default hook;
