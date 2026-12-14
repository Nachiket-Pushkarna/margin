import { useEffect, useId, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import type { Book } from '../model';
import { canRenameLocalFile, originalFileName } from '../storage/localPdfFile';

export interface BookAction {
  book: Book;
  kind: 'rename' | 'remove';
}

interface Props {
  action: BookAction;
  onCancel: () => void;
  onRename: (book: Book, title: string, renameOriginal: boolean) => Promise<boolean>;
  onRemove: (book: Book) => Promise<void>;
}

export function BookDialog({ action, onCancel, onRename, onRemove }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleInput = useRef<HTMLInputElement>(null);
  const heading = useId();
  const description = useId();
  const cancelButton = useRef<HTMLButtonElement>(null);
  const [title, setTitle] = useState(action.book.title);
  const [renameOriginal, setRenameOriginal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const isRename = action.kind === 'rename';
  const fileName = action.book.sample ? undefined : originalFileName(action.book);
  const diskRenameAvailable = !!fileName && canRenameLocalFile();

  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    if (isRename) titleInput.current?.select();
    else cancelButton.current?.focus();
    return () => node?.close();
  }, [isRename]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || (isRename && !title.trim())) return;
    setBusy(true);
    setError('');
    try {
      if (isRename) {
        if (!await onRename(action.book, title, renameOriginal)) return;
      } else {
        await onRemove(action.book);
      }
      onCancel();
    } catch (error) {
      setError(error instanceof Error ? error.message : 'The library could not be updated.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog className="book-dialog" ref={dialog} aria-labelledby={heading}
      aria-describedby={isRename ? undefined : description} onCancel={event => {
      event.preventDefault();
      if (!busy) onCancel();
    }}>
      <form onSubmit={submit}>
        <h2 id={heading}>{isRename ? 'Rename book' : 'Delete this book?'}</h2>
        {isRename ? (
          <>
            <label className="rename-field">
              <span>Book name</span>
              <input ref={titleInput} autoFocus required maxLength={160} value={title} disabled={busy}
                onChange={event => setTitle(event.target.value)} />
            </label>
            {diskRenameAvailable ? (
              <label className="rename-original">
                <input type="checkbox" checked={renameOriginal} disabled={busy}
                  onChange={event => setRenameOriginal(event.target.checked)} />
                <span><strong>Rename the original PDF too</strong>
                  <small>Choose the folder containing {fileName}. Margin verifies the new copy before removing the old filename.</small>
                </span>
              </label>
            ) : fileName && <p className="dialog-detail">This browser can change the library title. To rename the original file, use desktop Chrome or Edge.</p>}
          </>
        ) : (
          <p className="dialog-detail" id={description}>Delete <strong>{action.book.title}</strong> from your library? Your original PDF will stay on your device.</p>
        )}
        {error && <p className="dialog-error" role="alert">{error}</p>}
        <div className="dialog-buttons">
          <button ref={cancelButton} type="button" className="secondary" disabled={busy} onClick={onCancel}>Cancel</button>
          <button type="submit" className={isRename ? 'primary' : 'primary danger-fill'}
            disabled={busy || (isRename && !title.trim())}>
            {busy ? 'Working…' : !isRename ? 'Delete' : renameOriginal ? 'Choose folder and rename' : 'Save name'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
