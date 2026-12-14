import { useId, useState } from 'react';
import type { KeyboardEvent } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import type { Bookmark, Highlight } from '../model';
import { Contents } from './Contents';
import { Icon } from './Icon';
import { SidebarNotes } from './SidebarNotes';
import type { SidebarNoteActions } from './SidebarNotes';

const tabs = ['Contents', 'Highlights', 'Bookmarks', 'Notes'] as const;
type Tab = typeof tabs[number];

interface Props {
  visible: boolean;
  onClose: () => void;
  pdf?: PDFDocumentProxy;
  marks?: Highlight[];
  bookmarks?: Bookmark[];
  pageNotes?: SidebarNoteActions;
  currentPage?: number;
  onNavigate?: (page: number, highlightId?: number) => void;
  onRemoveHighlight?: (mark: Highlight) => void;
  onEditBookmark?: (page: number) => void;
  onRemoveBookmark?: (page: number) => void;
  onExport?: () => void;
  notify?: (message: string) => void;
}

export function ReaderSidebar({
  visible, onClose, pdf, marks = [], bookmarks = [], pageNotes, currentPage, onNavigate, onRemoveHighlight,
  onEditBookmark, onRemoveBookmark, onExport, notify,
}: Props) {
  const [tab, setTab] = useState<Tab>('Highlights');
  const id = useId();
  const sortedMarks = [...marks].sort((a, b) => a.page - b.page || a.id - b.id);
  const sortedBookmarks = [...bookmarks].sort((a, b) => a.page - b.page);

  function moveTab(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next = index;
    if (event.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length;
    else if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = tabs.length - 1;
    else return;
    const nextTab = tabs[next];
    if (!nextTab) return;
    event.preventDefault();
    event.stopPropagation();
    setTab(nextTab);
    document.getElementById(id + nextTab)?.focus();
  }

  return (
    <aside className="notes panel" id="notesPanel" aria-label="Reading sidebar" hidden={!visible}>
      <div className="panel-heading">
        <h2>Reading sidebar</h2>
        <button className="tool panel-close" type="button" aria-label="Close Highlights sidebar" title="Close Highlights sidebar"
          onClick={onClose}><Icon name="close" /></button>
      </div>
      <div className="sidebar-tabs" role="tablist" aria-label="Reading sidebar">
        {tabs.map((name, index) => (
          <button type="button" role="tab" key={name} id={id + name} aria-selected={name === tab}
            aria-controls={id + name + '-panel'} tabIndex={name === tab ? 0 : -1}
            onClick={() => setTab(name)} onKeyDown={event => moveTab(event, index)}>{name}</button>
        ))}
      </div>
      {tabs.map(name => (
        <div className="sidebar-tabpanel" key={name} role="tabpanel" tabIndex={0} id={id + name + '-panel'}
          aria-labelledby={id + name} hidden={tab !== name}>
          {tab === name && (!pdf ? <p className="sidebar-message">Open a PDF to get started.</p>
            : name === 'Contents' && onNavigate && notify ? <Contents pdf={pdf} onNavigate={onNavigate} notify={notify} />
            : name === 'Highlights' ? (
              sortedMarks.length ? sortedMarks.map(mark => (
                <article className={'mark ' + mark.color} key={mark.id}>
                  <button className="mark-link" type="button" onClick={() => onNavigate?.(mark.page, mark.id)}>
                    <small>Page {mark.page}</small><span>{mark.text || 'Freehand highlight'}</span>
                  </button>
                  <button className="tool remove-mark" type="button" aria-label={'Remove highlight on page ' + mark.page}
                    onClick={() => onRemoveHighlight?.(mark)}><Icon name="close" /></button>
                </article>
              )) : <p className="sidebar-message">No highlights yet. Select text or use the highlighter to add one.</p>
            ) : name === 'Notes' && pageNotes ? <SidebarNotes {...pageNotes} /> : name === 'Bookmarks' && (
              <>
                <button className="sidebar-action" type="button" disabled={!currentPage || !onEditBookmark}
                  onClick={() => { if (currentPage) onEditBookmark?.(currentPage); }}>
                  <Icon name="bookmark" />
                  {bookmarks.some(item => item.page === currentPage) ? 'Edit this page’s bookmark' : 'Bookmark this page'}
                </button>
                {sortedBookmarks.length ? sortedBookmarks.map(item => (
                  <article className="mark bookmark-card" key={item.page}>
                    <button className="mark-link" type="button" onClick={() => onNavigate?.(item.page)}>
                      <small>Page {item.page}</small>{item.note && <span>{item.note}</span>}
                    </button>
                    <button className="tool remove-mark" type="button" aria-label={'Edit bookmark on page ' + item.page}
                      onClick={() => onEditBookmark?.(item.page)}><Icon name="pen" /></button>
                    <button className="tool remove-mark" type="button" aria-label={'Remove bookmark on page ' + item.page}
                      onClick={() => onRemoveBookmark?.(item.page)}><Icon name="close" /></button>
                  </article>
                )) : <p className="sidebar-message">No bookmarks yet.</p>}
              </>
            ))}
        </div>
      ))}
      {pdf && <div className="sidebar-footer">
        <button className="sidebar-action" type="button" disabled={!onExport} onClick={onExport}>
          <Icon name="download" />Export Markdown
        </button>
      </div>}
    </aside>
  );
}
