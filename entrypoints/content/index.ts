import { prepareDownload, saveFile } from '@/lib/download';
import { mediaSelector, readNote } from '@/lib/note';
import css from './button.css?inline';

function positionButton(media: HTMLElement, button: HTMLButtonElement) {
  const area = media.getBoundingClientRect();
  const warning = media.querySelector('.note-warning-tip');
  let top = 16;
  let left = 16;
  let right = 16;
  if (warning?.getClientRects().length) {
    const icon = warning.querySelector('.icon-img')?.getBoundingClientRect();
    const text = warning.querySelector('.text')?.getBoundingClientRect();
    const bottom = Math.max(icon?.bottom ?? 0, text?.bottom ?? 0);
    top = (bottom || warning.getBoundingClientRect().bottom) - area.top + 10;
    if (icon?.width) left = icon.left - area.left;
  }

  // Short carousels can put the arrows on the same row as the button.
  // Reserve their full width even while they slide out of view.
  const buttonTop = area.top + top;
  const buttonBottom = buttonTop + button.offsetHeight;
  for (const arrow of media.querySelectorAll<HTMLElement>('.arrow-controller')) {
    const rect = arrow.getBoundingClientRect();
    if (rect.top >= buttonBottom || rect.bottom <= buttonTop) continue;
    if (arrow.classList.contains('left')) {
      left = Math.max(left, Math.max(arrow.offsetWidth, rect.right - area.left) + 8);
    } else if (arrow.classList.contains('right')) {
      right = Math.max(right, Math.max(arrow.offsetWidth, area.right - rect.left) + 8);
    }
  }
  button.style.top = `${top}px`;
  button.style.left = `${left}px`;
  button.style.maxWidth = `calc(100% - ${left + right}px)`;
}

export default defineContentScript({
  matches: ['https://www.xiaohongshu.com/*'],
  async main(ctx) {
    const idle = '下载全部原图';
    let busy = false;
    let resetTimer: number | undefined;

    async function download() {
      if (busy) return '正在下载，请稍候';
      busy = true;
      clearTimeout(resetTimer);
      const button = ui.mounted;
      if (button) {
        button.classList.add('show-status');
        button.disabled = true;
      }
      let status: string;
      let duration: number;
      try {
        // Snapshot the current note once, even if the user switches notes.
        const note = readNote();
        const progress = (done: number) => {
          if (button?.disabled) button.textContent = `获取原图 ${done}/${note.ids.length}`;
        };
        progress(0);
        const file = await prepareDownload(note, progress);
        saveFile(file);
        status = `已发起下载 · ${note.ids.length} 张`;
        duration = 1500;
      } catch (error) {
        status = error instanceof Error ? error.message : '下载失败，请重试';
        duration = 4000;
      } finally {
        busy = false;
      }
      if (button) {
        button.disabled = false;
        button.textContent = status;
        resetTimer = ctx.setTimeout(async () => {
          button.classList.remove('show-status');
          // Keep the result text during fade-out. A retry can interrupt the fade.
          await Promise.allSettled(button.getAnimations().map(animation => animation.finished));
          if (!button.classList.contains('show-status')) button.textContent = idle;
        }, duration);
      }
      return status;
    }

    let hoverEvents: AbortController | undefined;
    const ui = await createShadowRootUi(ctx, {
      name: 'xhs-original-download',
      position: 'inline',
      anchor: mediaSelector,
      css,
      onMount(container, _shadow, host) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = idle;
        button.title = '单图保留原始格式，多图按顺序保存为 ZIP';
        button.setAttribute('aria-live', 'polite');
        button.onclick = (event) => {
          event.stopPropagation();
          if (event.isTrusted) void download();
        };
        // The pointer may already be over the carousel when a note opens.
        const media = host.parentElement!;
        hoverEvents = new AbortController();
        const { signal } = hoverEvents;
        button.classList.toggle('media-hovered', media.matches(':hover'));
        media.addEventListener('mouseenter', () => button.classList.add('media-hovered'), { signal });
        media.addEventListener('mouseleave', () => button.classList.remove('media-hovered'), { signal });
        container.append(button);
        return button;
      },
      onRemove() {
        hoverEvents?.abort();
      },
    });
    const resize = new ResizeObserver(() => {
      const media = ui.shadowHost.parentElement;
      if (media && ui.mounted) positionButton(media, ui.mounted);
    });
    let observed: Element[] = [];

    // Switching notes may replace the player in one render, with the selector
    // matching both before and after. Track the actual parent of the button.
    function syncButton() {
      const media = document.querySelector(mediaSelector);
      if (ui.shadowHost.parentElement !== media) {
        if (ui.mounted) ui.remove();
        if (media) ui.mount();
      }
      // The warning and arrows can arrive after the carousel has mounted.
      const targets = media && ui.mounted ? [
        media, ui.mounted, ...media.querySelectorAll('.note-warning-tip, .note-warning-tip > *, .arrow-controller'),
      ] : [];
      if (targets.length === observed.length && targets.every((el, i) => el === observed[i])) return;
      resize.disconnect();
      observed = targets;
      for (const el of targets) resize.observe(el, { box: 'border-box' });
    }
    const observer = new MutationObserver(syncButton);
    observer.observe(document, {
      subtree: true, childList: true, attributeFilter: ['data-type', 'data-xhs-gallery', 'class'],
    });
    ctx.onInvalidated(() => {
      observer.disconnect();
      resize.disconnect();
    });
    syncButton();

    browser.runtime.onMessage.addListener((message, sender, reply) => {
      if (sender.id !== browser.runtime.id || message !== 'download-note') return;
      void download().then(reply);
      return true;
    });
  },
});
