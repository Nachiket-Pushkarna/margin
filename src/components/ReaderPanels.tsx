import { useRef } from 'react';
import type { Ref } from 'react';
import { Icon } from './Icon';
import { BookTitle } from './BookTitle';
import type { ResizablePanel } from '../storage/panelWidths';

interface HeaderProps {
  title?: string;
  panelsVisible: Record<ResizablePanel, boolean>;
  onTogglePanel: (panel: ResizablePanel) => void;
  importing: boolean;
  viewSlotRef: Ref<HTMLDivElement>;
  onImport: (file: File) => void;
}

export function Header({ title, panelsVisible, onTogglePanel, importing, onImport, viewSlotRef }: HeaderProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  return (
    <header className="top">
      <div className="header-leading">
        <a className="identity" href="#home" aria-label="Margin home"><span className="logo"><Icon name="brand" /></span><span className="wordmark">margin<span className="period">.</span></span></a>
        <button id="library-toggle" className="tool" type="button" aria-label="Library" aria-controls="libraryPanel"
          title={panelsVisible.library ? 'Hide Library' : 'Show Library'}
          aria-expanded={panelsVisible.library} onClick={() => onTogglePanel('library')}>
          <Icon name="book" />
        </button>
        <button id="notes-toggle" className="tool" type="button" aria-label="Highlights sidebar" aria-controls="notesPanel"
          title={panelsVisible.notes ? 'Hide Highlights sidebar' : 'Show Highlights sidebar'}
          aria-expanded={panelsVisible.notes} onClick={() => onTogglePanel('notes')}>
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
