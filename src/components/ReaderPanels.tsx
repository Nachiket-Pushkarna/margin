import { useRef } from 'react';
import type { Ref } from 'react';
import { Icon } from './Icon';
import { BookTitle } from './BookTitle';

interface HeaderProps {
  title?: string;
  panel: Panel;
  onPanel: (panel: Panel) => void;
  importing: boolean;
  viewSlotRef: Ref<HTMLDivElement>;
  onImport: (file: File) => void;
}

export function Header({ title, panel, onPanel, importing, onImport, viewSlotRef }: HeaderProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  return (
    <header className="top">
      <div className="header-leading">
        <a className="identity" href="#home" aria-label="Margin home"><span className="logo"><Icon name="brand" /></span><span className="wordmark">margin<span className="period">.</span></span></a>
        <button className="tool mobile-library" type="button" aria-label="Library" aria-controls="libraryPanel"
          aria-expanded={panel === 'library'} onClick={() => onPanel(panel === 'library' ? null : 'library')}>
          <Icon name="book" />
        </button>
        <button className="tool notes-toggle" type="button" aria-label="Reading sidebar" title="Contents, highlights, bookmarks, and notes" aria-controls="notesPanel"
          aria-expanded={panel === 'notes'} onClick={() => onPanel(panel === 'notes' ? null : 'notes')}>
          <Icon name="highlights" />
        </button>
      </div>
      <BookTitle title={title} />
      <div className="header-actions">
        <div className="view-slot" ref={viewSlotRef} />
        <button className="primary open-pdf" type="button" disabled={importing}
          aria-label={importing ? 'Opening PDF' : 'Open PDF'} onClick={() => fileInput.current?.click()}>
          <Icon name="plus" /><span>{importing ? 'Opening…' : 'Open PDF'}</span>
        </button>
      </div>
      <input ref={fileInput} type="file" accept=".pdf,application/pdf" aria-label="Choose PDF" hidden
        onChange={event => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = '';
          if (file) onImport(file);
        }} />
    </header>
  );
}

export type Panel = 'library' | 'notes' | null;
