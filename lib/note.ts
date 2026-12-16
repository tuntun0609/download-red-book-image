export const mediaSelector = '#noteContainer:not([data-type="video"]) .media-container:has(.note-slider)';

export function fileIdFromUrl(value: string) {
  const url = URL.parse(value);
  if (!url || !/^https?:$/.test(url.protocol) || !url.hostname.endsWith('.xhscdn.com')) return;

  // The signed preview path contains a timestamp and signature before the
  // file ID. Keep the ID's directory (e.g. notes_uhdr/) but drop the rendition.
  const id = url.pathname.split('!')[0]!.replace(/^\/(?:\d{10,14}\/[a-f\d]{32}\/)?/i, '');
  if (/^(?:[\w-]+\/)*[\w-]{8,}(?:\.[a-z0-9]+)?$/i.test(id)) return id;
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

export function readNote() {
  const media = document.querySelector(mediaSelector);
  if (!media) throw new Error('请先打开一篇图文笔记');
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
  const title = media.closest('#noteContainer')?.querySelector('#detail-title')?.textContent;
  const id = location.pathname.match(/\/([a-f\d]{24})\/?$/i)?.[1];
  const name = Array.from((title ?? '').replace(/[\\/:*?"<>|\p{Cc}]/gu, '').trim()).slice(0, 40).join('');
  return {
    name: [name || '小红书笔记', id].filter(Boolean).join('_'),
    ids: orderedIds(slides, total ? Number(total) : undefined),
  };
}
