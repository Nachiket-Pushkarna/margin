import type { PageNote } from '../model';
import { Icon } from './Icon';

export interface SidebarNoteActions {
  entries: PageNote[];
  activeId?: number;
  onJump: (note: PageNote) => void;
  onEdit: (note: PageNote) => void;
}

export function SidebarNotes({ entries, activeId, onJump, onEdit }: SidebarNoteActions) {
  const sorted = [...entries].sort((a, b) => a.page - b.page || a.id - b.id);
  if (!sorted.length) return <p className="sidebar-message">Select text or use the note tool to draw a box around a diagram or passage.</p>;

  return sorted.map(note => (
    <article className="mark sidebar-note" key={note.id} data-active={activeId === note.id || undefined}>
      <button className="mark-link" type="button" onClick={() => onJump(note)}>
        <small>Page {note.page} · {note.anchor.kind === 'text' ? 'Text' : 'Area'}</small>
        <span>{note.text}</span>
        {note.anchor.kind === 'text' && <small className="note-excerpt">{note.anchor.text}</small>}
      </button>
      <button className="tool remove-mark" type="button" aria-label={'Edit note on page ' + note.page}
        onClick={() => onEdit(note)}><Icon name="pen" /></button>
    </article>
  ));
}
