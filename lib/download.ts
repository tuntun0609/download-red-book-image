import { zipSync } from 'fflate';

const origins = ['https://sns-img-qc.xhscdn.com', 'https://ci.xiaohongshu.com'];

function imageExtension(data: Uint8Array) {
  const tag = (offset: number, length = 4) =>
    String.fromCharCode(...data.subarray(offset, offset + length));
  if (data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) return 'jpg';
  if (data[0] === 0x89 && tag(1, 3) === 'PNG') return 'png';
  if (tag(0) === 'RIFF' && tag(8) === 'WEBP') return 'webp';
  if (tag(0, 3) === 'GIF') return 'gif';
  if (tag(4) === 'ftyp') {
    const brand = tag(8);
    if (['heic', 'heix', 'hevc', 'hevx'].includes(brand)) return 'heic';
    if (['mif1', 'msf1'].includes(brand)) return 'heif';
    if (['avif', 'avis'].includes(brand)) return 'avif';
  }
}

async function original(id: string, index: number) {
  for (const origin of origins) {
    try {
      const response = await fetch(`${origin}/${id}`, {
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        redirect: 'error',
        signal: AbortSignal.timeout(30000),
      });
      if (!response.ok) continue;
      const bytes = new Uint8Array(await response.arrayBuffer());
      const ext = imageExtension(bytes);
      if (ext) return { bytes, ext };
    } catch {
      // Try the other original-file host, never the preview rendition.
    }
  }
  throw new Error(`第 ${index + 1} 张原图获取失败，请重试`);
}

export async function prepareDownload(
  note: { ids: string[]; name: string },
  progress: (done: number) => void,
) {
  const images = [];
  let done = 0;
  for (let i = 0; i < note.ids.length; i += 3) {
    const batch = await Promise.allSettled(note.ids.slice(i, i + 3).map(async (id, offset) => {
      const image = await original(id, i + offset);
      progress(++done);
      return image;
    }));
    for (const result of batch) {
      if (result.status === 'rejected') throw result.reason;
      images.push(result.value);
    }
  }

  if (images.length === 1) {
    const { bytes, ext } = images[0]!;
    return new File([bytes], `${note.name}.${ext}`);
  }
  const files = Object.fromEntries(images.map(({ bytes, ext }, i) => [
    `${String(i + 1).padStart(2, '0')}.${ext}`, bytes,
  ]));
  return new File([zipSync(files, { level: 0 })], `${note.name}.zip`, { type: 'application/zip' });
}

export function saveFile(file: File) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}
