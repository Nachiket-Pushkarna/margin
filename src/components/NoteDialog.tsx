import { useEffect, useId, useRef, useState } from 'react';
import type { NewPageNote, PageNote } from '../model';
import { Icon } from './Icon';

export function NoteDialog({ draft, onClose, onSave, onRemove }: {
  draft: NewPageNote | PageNote;
  onClose: () => void;
  onSave: (note: NewPageNote | PageNote) => Promise<void>;
  onRemove: (id: number) => Promise<void>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const [text, setText] = useState(draft.text);
  const [busy, setBusy] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [error, setError] = useState('');
  const id = 'id' in draft ? draft.id : undefined;

  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => node?.close();
  }, []);

  async function submit() {
    if (busy || (!confirmRemove && !text.trim())) return;
    setBusy(true);
    setError('');
    try {
      if (confirmRemove && id !== undefined) await onRemove(id);
      else await onSave({ ...draft, text: text.trim() });
      onClose();
    } catch {
      setError(confirmRemove ? 'Could not delete this note.' : 'Could not save this note.');
      setBusy(false);
    }
  }

  return (
    <dialog className="book-dialog note-dialog" ref={dialog} aria-labelledby={title} onCancel={event => {
      event.preventDefault();
      if (!busy) onClose();
    }}>
      <form onSubmit={event => { event.preventDefault(); void submit(); }}>
        <h2 id={title}>{confirmRemove ? 'Delete this note?' : id === undefined ? 'Add note' : 'Edit note'}</h2>
        <p className="note-context">Page {draft.page} · {draft.anchor.kind === 'text' ? 'Selected text' : 'Selected area'}</p>
        {draft.anchor.kind === 'text' && !confirmRemove && <blockquote>{draft.anchor.text}</blockquote>}
        {!confirmRemove && <label className="rename-field">
          Note
          <textarea rows={4} maxLength={2000} autoFocus value={text} disabled={busy} placeholder="Write a note…"
            onChange={event => setText(event.target.value)} onKeyDown={event => {
              if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }
            }} />
        </label>}
        {error && <p className="dialog-error" role="alert">{error}</p>}
        <div className="dialog-buttons">
          {id !== undefined && !confirmRemove && <button type="button" className="tool note-delete" aria-label="Delete note"
            disabled={busy} onClick={() => { setError(''); setConfirmRemove(true); }}><Icon name="trash" /></button>}
          <button type="button" className="secondary" disabled={busy} onClick={() => {
            if (confirmRemove) { setConfirmRemove(false); setError(''); } else onClose();
          }}>Cancel</button>
          <button type="submit" className={'primary' + (confirmRemove ? ' danger-fill' : '')}
            disabled={busy || (!confirmRemove && !text.trim())}>{confirmRemove ? 'Delete note' : 'Save note'}</button>
        </div>
      </form>
    </dialog>
  );
}
