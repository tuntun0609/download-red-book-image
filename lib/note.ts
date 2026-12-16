export const videoSelector = '#noteContainer[data-type="video"] .media-container';
export const mediaSelector = [
  '#noteContainer:not([data-type="video"]) .media-container:has(.note-slider)',
  `${videoSelector}[data-xhs-gallery]`,
].join(', ');

export function noteIdFromPath(path: string) {
  return path.match(/\/([a-f\d]{24})\/?$/i)?.[1];
}

function isFileId(id: unknown): id is string {
  return typeof id === 'string' && /^(?:[\w-]+\/)*[\w-]{8,}(?:\.[a-z0-9]+)?$/i.test(id);
}

export function fileIdFromUrl(value: string) {
  const url = URL.parse(value);
  if (!url || !/^https?:$/.test(url.protocol) || !url.hostname.endsWith('.xhscdn.com')) return;

  // The signed preview path contains a timestamp and signature before the
  // file ID. Keep the ID's directory (e.g. notes_uhdr/) but drop the rendition.
  const id = url.pathname.split('!')[0]!.replace(/^\/(?:\d{10,14}\/[a-f\d]{32}\/)?/i, '');
  if (isFileId(id)) return id;
}

type VideoImage = { fileId?: string; urlDefault?: string };
export type PageNote = { noteId?: string; type?: string; imageList?: VideoImage[] };

export function videoGallery(id: string, note?: PageNote) {
  if (note?.type !== 'video' || note.noteId !== id) return;
  const images = note.imageList;
  if (!Array.isArray(images) || images.length < 2) return;
  const ids = Array.from(images, image => image?.fileId || fileIdFromUrl(image?.urlDefault ?? ''));
  if (ids.every(isFileId)) return [id, ...ids].join(' ');
}

// The page can modify DOM attributes. Check the current route and each path again.
export function readGallery(value: string | null, id: string | undefined) {
  const [owner, ...ids] = (value ?? '').split(' ');
  if (!id || owner !== id || ids.length < 2 || !ids.every(isFileId)) {
    throw new Error('未找到完整的多图视频原图，请确认笔记类型或刷新重试');
  }
  return ids;
}

type Slide = { index: number; src: string };

export function orderedIds(slides: Slide[], expected?: number) {
  const ids = new Map<number, string>();
  for (const { index, src } of slides) {
    const id = fileIdFromUrl(src);
    if (id && Number.isInteger(index) && index >= 0) ids.set(index, id);
  }
  const count = expected ?? new Set(slides.map(slide => slide.index)).size;
  if (!count || ids.size !== count || !ids.has(0) || Math.max(...ids.keys()) !== count - 1) {
    throw new Error('图片未加载完整，请稍后重试');
  }
  return Array.from({ length: count }, (_, i) => ids.get(i)!);
}

function readCarousel(media: Element) {
  const slides = Array.from(
    media.querySelectorAll<HTMLElement>('.note-slider .swiper-wrapper > .swiper-slide:not(.swiper-slide-duplicate)'),
    (slide, i) => {
      const img = slide.querySelector('img');
      return {
        index: Number(slide.dataset.swiperSlideIndex ?? slide.dataset.index ?? i),
        src: img?.dataset.src || img?.getAttribute('src') || img?.currentSrc || '',
      };
    },
  );
  const total = media.querySelector('.fraction')?.textContent?.match(/\/\s*(\d+)/)?.[1];
  return orderedIds(slides, total ? Number(total) : undefined);
}

export function readNote() {
  const media = document.querySelector(mediaSelector);
  if (!media) throw new Error('请打开图文笔记或保留多张原图的视频笔记');
  const title = media.closest('#noteContainer')?.querySelector('#detail-title')?.textContent;
  const id = noteIdFromPath(location.pathname);
  const name = Array.from((title ?? '').replace(/[\\/:*?"<>|\p{Cc}]/gu, '').trim()).slice(0, 40).join('');
  return {
    name: [name || '小红书笔记', id].filter(Boolean).join('_'),
    ids: media.matches(videoSelector)
      ? readGallery(media.getAttribute('data-xhs-gallery'), id)
      : readCarousel(media),
  };
}
