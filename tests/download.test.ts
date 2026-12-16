import { afterEach, expect, mock, spyOn, test } from 'bun:test';
import { unzipSync } from 'fflate';
import { prepareDownload } from '../lib/download';

const heic = new TextEncoder().encode('\x00\x00\x00$ftypheic\x00\x00\x00\x00mif1');
const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0xff, 0xd9]);
const note = { ids: ['notes_uhdr/photo0000'], name: '图文笔记' };
const noop = () => {};

afterEach(() => mock.restore());

test('keeps the source bytes and actual extension for a single image', async () => {
  const mockFetch = spyOn(globalThis, 'fetch').mockResolvedValue(new Response(heic));
  const file = await prepareDownload(note, noop);
  expect(mockFetch.mock.calls[0]![0]).toBe('https://sns-img-qc.xhscdn.com/notes_uhdr/photo0000');
  expect(file.name).toBe('图文笔记.heic');
  expect(new Uint8Array(await file.arrayBuffer())).toEqual(heic);
});

test('stores originals in note order, even when requests finish out of order', async () => {
  spyOn(globalThis, 'fetch')
    .mockReturnValueOnce(Bun.sleep(5).then(() => new Response(heic)))
    .mockResolvedValueOnce(new Response(jpg));
  const progress: number[] = [];
  const file = await prepareDownload({ ...note, ids: [...note.ids, 'photo0001'] }, n => progress.push(n));
  expect(file.name).toBe('图文笔记.zip');
  const files = unzipSync(new Uint8Array(await file.arrayBuffer()));
  expect(Object.keys(files)).toEqual(['01.heic', '02.jpg']);
  expect(files['01.heic']).toEqual(heic);
  expect(files['02.jpg']).toEqual(jpg);
  expect(progress).toEqual([1, 2]);
});

test('tries the secondary original host when the primary host fails', async () => {
  const mockFetch = spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(new Response(null, { status: 404 }))
    .mockResolvedValueOnce(new Response(jpg));
  const file = await prepareDownload(note, noop);
  expect(mockFetch.mock.calls[1]![0]).toBe('https://ci.xiaohongshu.com/notes_uhdr/photo0000');
  expect(file.name).toBe('图文笔记.jpg');
});

test('never substitutes a preview or a failed response for an original', async () => {
  const mockFetch = spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(new Response('<html>error</html>'))
    .mockResolvedValueOnce(new Response('<html>error</html>'));
  await expect(prepareDownload(note, noop)).rejects.toThrow('第 1 张原图获取失败');
  expect(mockFetch).toHaveBeenCalledTimes(2);
});
