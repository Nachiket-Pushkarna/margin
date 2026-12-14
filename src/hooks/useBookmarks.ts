import { useEffect, useState } from 'react';
import type { Bookmark } from '../model';
import { deleteBookmark, listBookmarks, saveBookmark } from '../storage/database';

export function useBookmarks(bookId: string, notify: (message: string) => void) {
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    void listBookmarks(bookId).then(
      entries => {
        if (!active) return;
        setBookmarks(entries);
        setReady(true);
      },
      () => { if (active) notify('Could not load saved bookmarks.'); },
    );
    return () => { active = false; };
  }, [bookId, notify]);

  async function save(page: number, note: string) {
    const bookmark = { bookId, page, note: note.trim() };
    await saveBookmark(bookmark);
    setBookmarks(previous => [...previous.filter(item => item.page !== page), bookmark]);
    notify('Bookmark saved');
  }

  async function remove(page: number) {
    try {
      await deleteBookmark(bookId, page);
      setBookmarks(previous => previous.filter(item => item.page !== page));
      notify('Bookmark removed');
    } catch { notify('Could not remove this bookmark.'); }
  }

  return { bookmarks, ready, save, remove };
}
