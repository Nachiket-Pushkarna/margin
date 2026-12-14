import { useEffect, useState } from 'react';
import type { NewPageNote, PageNote } from '../model';
import { deletePageNote, listPageNotes, savePageNote } from '../storage/database';

export function usePageNotes(bookId: string, notify: (message: string) => void) {
  const [entries, setEntries] = useState<PageNote[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    void listPageNotes(bookId).then(notes => {
      if (!active) return;
      setEntries(notes);
      setReady(true);
    }, () => { if (active) notify('Could not load saved notes.'); });
    return () => { active = false; };
  }, [bookId, notify]);

  async function save(note: NewPageNote | PageNote) {
    const saved = await savePageNote(note);
    setEntries(previous => [...previous.filter(item => item.id !== saved.id), saved]);
    return saved;
  }

  async function remove(id: number) {
    await deletePageNote(id);
    setEntries(previous => previous.filter(item => item.id !== id));
  }

  return { entries, ready, save, remove };
}
