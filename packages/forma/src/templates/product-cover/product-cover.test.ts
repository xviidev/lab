import { expect, it } from 'vitest';
import { layoutProductHook } from './components/hook';
import { createLibraryFillDraft } from '../../panels/template-input-values';
import type { BannerPage } from '../../studio-types';

const measure = (text: string, font: { size: number }) => Array.from(text).length * font.size * .55;
const texts = ['Nyari celana formal tapi nggak pengen kelihatan kaku? 👖✨',
  'Nyari celana formal tapi nggak pengen kelihatan ==kaku?== 👖✨',
  'Celana formal\n==Tetap santai== 👖✨', 'Nyari celana formal yang tetap nyaman dipakai seharian? Pilihan ini cocok buat kamu yang ingin terlihat rapi di kantor tanpa merasa kaku saat bergerak dan menjalani aktivitas harian.'];

it.each(texts)('keeps a complete hook within the lower artwork area: %s', text => {
  const node = layoutProductHook(text, '#fa0', measure);
  if (node.type !== 'RichText') throw new Error('Expected hook spans');
  expect(node.spans.map(span => span.text).join('').replace(/\s/g, '')).toBe(text.replace(/==|\s/g, ''));
  expect(Math.min(...node.spans.map(span => span.y))).toBeGreaterThanOrEqual(756);
  expect(Math.max(...node.spans.map(span => span.y + span.fontSize * 1.08))).toBeCloseTo(1184);
  expect(node.spans.every(span => span.x >= 100 && span.x + measure(span.text, { size: span.fontSize }) <= 980.01)).toBe(true);
});

it('preserves the written hook when filling product data', () => {
  const page = { templateId: 'product-cover', title: texts[0] } as BannerPage;
  const product = { id: 'pants', name: 'Celana Formal', image: 'data:image/png;base64,AA==', minPrice: 0, maxPrice: 0 };
  const draft = createLibraryFillDraft(page, 'page.product', product, '007');
  expect(draft.title).toBeUndefined();
  expect(draft.image).toBe(product.image);
  expect(draft.code).toBe('007');
  expect(page.title).toBe(texts[0]);
});
