import { useCallback, useEffect, useState } from 'react';
import type { Highlight, NewHighlight } from '../model';
import { deleteHighlight, listHighlights, saveHighlight } from '../storage/database';

export function useHighlights(bookId: string | undefined, notify: (message: string) => void) {
  const [loaded, setLoaded] = useState<{ bookId: string; marks: Highlight[] }>();
  const marks = bookId && loaded?.bookId === bookId ? loaded.marks : [];
  const ready = !!bookId && loaded?.bookId === bookId;

  useEffect(() => {
    if (!bookId) return;
    let active = true;
    void listHighlights(bookId).then(
      marks => { if (active) setLoaded({ bookId, marks }); },
      () => {
        if (active) notify('Could not load saved highlights.');
      },
    );
    return () => { active = false; };
  }, [bookId, notify]);

  const add = useCallback(async (mark: NewHighlight) => {
    try {
      const saved = await saveHighlight(mark);
      setLoaded(previous => previous?.bookId === saved.bookId
        ? { ...previous, marks: [...previous.marks, saved] }
        : previous);
      notify('Highlight saved');
    } catch { notify('Could not save this highlight.'); }
  }, [notify]);

  async function remove(mark: Highlight) {
    try {
      await deleteHighlight(mark.id);
      setLoaded(previous => previous?.bookId === mark.bookId
        ? { ...previous, marks: previous.marks.filter(item => item.id !== mark.id) }
        : previous);
    } catch { notify('Could not remove this highlight.'); }
  }

  return { marks, ready, add, remove };
}
