import { useEffect, useId, useRef, useState } from 'react';

export function BookmarkDialog({ page, initialNote, onClose, onSave }: {
  page: number;
  initialNote?: string;
  onClose: () => void;
  onSave: (page: number, note: string) => Promise<void>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const [note, setNote] = useState(initialNote ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => node?.close();
  }, []);

  return (
    <dialog className="book-dialog" ref={dialog} aria-labelledby={title} onCancel={event => {
      event.preventDefault();
      if (!saving) onClose();
    }}>
      <form onSubmit={event => {
        event.preventDefault();
        if (saving) return;
        setSaving(true);
        setError(false);
        void onSave(page, note).then(onClose, () => { setError(true); setSaving(false); });
      }}>
        <h2 id={title}>Bookmark page {page}</h2>
        <label className="rename-field">
          Note (optional)
          <textarea rows={4} maxLength={500} autoFocus value={note} disabled={saving}
            onChange={event => setNote(event.target.value)} />
        </label>
        {error && <p className="dialog-error" role="alert">Could not save this bookmark.</p>}
        <div className="dialog-buttons">
          <button type="button" className="secondary" disabled={saving} onClick={onClose}>Cancel</button>
          <button type="submit" className="primary" disabled={saving}>{saving ? 'Saving…' : 'Save bookmark'}</button>
        </div>
      </form>
    </dialog>
  );
}
