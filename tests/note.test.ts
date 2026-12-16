import { expect, test } from 'bun:test';
import { fileIdFromUrl, orderedIds } from '../lib/note';

const prefix = `https://sns-webpic-qc.xhscdn.com/202601010000/${'a'.repeat(32)}/`;
const slide = (index: number) => ({
  index,
  src: `${prefix}photo000${index}!nd_dft_wlteh_webp_3`,
});

test('keeps the complete file ID without the preview signature or style', () => {
  expect(fileIdFromUrl(`${prefix}notes_uhdr/photo0001!nd_dft_wlteh_webp_3?foo=1`))
    .toBe('notes_uhdr/photo0001');
  expect(fileIdFromUrl(slide(0).src)).toBe('photo0000');
  expect(fileIdFromUrl('https://sns-img-qc.xhscdn.com/photo0001')).toBe('photo0001');
});

test('rejects unrelated hosts and placeholders', () => {
  for (const src of ['', 'data:image/gif;base64,AAAA', 'https://xhscdn.com.example.org/photo0001']) {
    expect(fileIdFromUrl(src)).toBeUndefined();
  }
});

test('orders by slide number, eliminating loop clones but keeping repeated photos', () => {
  const repeated = { ...slide(0), index: 2 };
  expect(orderedIds([repeated, slide(1), slide(0), repeated, slide(0)], 3))
    .toEqual(['photo0000', 'photo0001', 'photo0000']);
  expect(orderedIds([slide(0), slide(0), slide(0)])).toEqual(['photo0000']);
});

test('rejects incomplete or empty carousels instead of creating a partial archive', () => {
  expect(() => orderedIds([])).toThrow();
  expect(() => orderedIds([slide(0), slide(2)])).toThrow();
  expect(() => orderedIds([slide(0)], 2)).toThrow();
  expect(() => orderedIds([slide(0), { index: 1, src: '' }])).toThrow();
});
