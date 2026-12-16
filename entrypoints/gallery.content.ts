import { noteIdFromPath, videoGallery, videoSelector, type PageNote } from '@/lib/note';

type NoteState = {
  currentNoteId?: string;
  noteDetailMap?: Record<string, { note?: PageNote }>;
};

type AppRoot = Element & {
  __vue_app__?: {
    config: { globalProperties: { $pinia?: { state: { value: { note?: NoteState } } } } };
  };
};

function currentGallery() {
  const id = noteIdFromPath(location.pathname);
  if (!id) return;
  // In-app navigation updates the live store but can leave the initial note intact.
  const root = document.querySelector<AppRoot>('#app');
  const live = root?.__vue_app__?.config.globalProperties.$pinia?.state.value.note;
  if (live?.currentNoteId && live.currentNoteId !== id) return;
  const initial = (window as Window & { __INITIAL_STATE__?: { note?: NoteState } }).__INITIAL_STATE__;
  const note = live?.noteDetailMap?.[id]?.note ?? initial?.note?.noteDetailMap?.[id]?.note;
  return videoGallery(id, note);
}

// The isolated download script cannot access the page's JavaScript state.
// Expose only the current gallery's note ID and ordered file IDs on its player.
export default defineContentScript({
  matches: ['https://www.xiaohongshu.com/*'],
  world: 'MAIN',
  main() {
    function update() {
      const media = document.querySelector<HTMLElement>(videoSelector);
      if (!media) return;
      const gallery = currentGallery();
      if (gallery === media.dataset.xhsGallery) return;
      if (gallery) media.dataset.xhsGallery = gallery;
      else delete media.dataset.xhsGallery;
    }

    new MutationObserver(update).observe(document, {
      subtree: true, childList: true, attributeFilter: ['data-type', 'src'],
    });
    update();
  },
});
