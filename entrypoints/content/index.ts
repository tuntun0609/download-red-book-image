import { prepareDownload, saveFile } from '@/lib/download';
import { mediaSelector, readNote } from '@/lib/note';
import css from './button.css?inline';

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
      if (button) button.disabled = true;
      let status: string;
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
      } catch (error) {
        status = error instanceof Error ? error.message : '下载失败，请重试';
      } finally {
        busy = false;
      }
      if (button) {
        button.disabled = false;
        button.textContent = status;
        resetTimer = ctx.setTimeout(() => { button.textContent = idle; }, 4000);
      }
      return status;
    }

    const ui = await createShadowRootUi(ctx, {
      name: 'xhs-original-download',
      position: 'inline',
      anchor: mediaSelector,
      css,
      onMount(container) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = idle;
        button.title = '单图保留原始格式，多图按顺序保存为 ZIP';
        button.setAttribute('aria-live', 'polite');
        button.onclick = (event) => {
          event.stopPropagation();
          if (event.isTrusted) void download();
        };
        container.append(button);
        return button;
      },
    });
    // Switching notes may replace the player in one render, with the selector
    // matching both before and after. Track the actual parent of the button.
    function syncButton() {
      const media = document.querySelector(mediaSelector);
      if (ui.shadowHost.parentElement !== media) {
        if (ui.mounted) ui.remove();
        if (media) ui.mount();
      }
      // The warning can appear after the carousel has already mounted.
      if (media) ui.shadowHost.toggleAttribute('data-warning', !!media.querySelector('.note-warning-tip'));
    }
    const observer = new MutationObserver(syncButton);
    observer.observe(document, {
      subtree: true, childList: true, attributeFilter: ['data-type', 'data-xhs-gallery', 'class'],
    });
    ctx.onInvalidated(() => observer.disconnect());
    syncButton();

    browser.runtime.onMessage.addListener((message, sender, reply) => {
      if (sender.id !== browser.runtime.id || message !== 'download-note') return;
      void download().then(reply);
      return true;
    });
  },
});
