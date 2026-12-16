import { expect, test } from 'bun:test';
import { fileIdFromUrl, noteIdFromPath, orderedIds, readGallery, videoGallery } from '../lib/note';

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

const noteId = '0123456789abcdef01234567';
const photo = { fileId: 'notes_pre_post/photo0001' };
const video = { type: 'video', noteId, imageList: [photo, { urlDefault: slide(2).src }, photo] };

test('reads a video gallery in order, preserving paths and repeated images', () => {
  const gallery = videoGallery(noteId, video);
  expect(gallery).toBeDefined();
  expect(readGallery(gallery!, noteIdFromPath('/explore/' + noteId)))
    .toEqual(['notes_pre_post/photo0001', 'photo0002', 'notes_pre_post/photo0001']);
});

test('ignores normal videos, non-video notes and incomplete galleries', () => {
  expect(videoGallery(noteId, { ...video, imageList: [photo] })).toBeUndefined();
  expect(videoGallery(noteId, { ...video, type: 'normal' })).toBeUndefined();
  expect(videoGallery(noteId, { ...video, imageList: [photo, {}, photo] })).toBeUndefined();
  expect(videoGallery(noteId, { ...video, imageList: [photo, { fileId: '../photo0002' }] }))
    .toBeUndefined();
});

test('rejects a previous note or an invalid gallery attribute before downloading', () => {
  const other = 'abcdef0123456789abcdef01';
  expect(videoGallery(other, video)).toBeUndefined();
  expect(() => readGallery(videoGallery(noteId, video)!, other)).toThrow();
  expect(() => readGallery(null, noteId)).toThrow();
  expect(() => readGallery(noteId + ' photo0001', noteId)).toThrow();
  expect(() => readGallery(noteId + ' photo0001 https://example.org/photo0002', noteId)).toThrow();
});
