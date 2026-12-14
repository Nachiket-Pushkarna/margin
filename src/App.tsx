import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { Header } from './components/ReaderPanels';
import { ReaderSidebar } from './components/ReaderSidebar';
import type { ResizablePanel } from './storage/panelWidths';
import { BookDialog } from './components/BookDialog';
import type { BookAction } from './components/BookDialog';
import { Library } from './components/Library';
import { PanelResizeHandle } from './components/PanelResizeHandle';
import { usePanelWidths } from './hooks/usePanelWidths';
import type { CSSProperties, ReactNode } from 'react';
import { ReadingRoom } from './components/ReadingRoom';
import { useLibrary } from './hooks/useLibrary';

export function App() {
  const [drawer, setDrawer] = useState<ResizablePanel | null>(null);
  const [dockedOpen, setDockedOpen] = useState({ library: true, notes: true });
  const [viewSlot, setViewSlot] = useState<HTMLDivElement | null>(null);
  const [bookAction, setBookAction] = useState<BookAction | null>(null);
  const [toast, setToast] = useState('');
  const timer = useRef<number>(undefined);
  const [, updateLibraryProgress] = useReducer((version: number) => version + 1, 0);
  const notify = useCallback((message: string) => {
    clearTimeout(timer.current);
    setToast(message);
    timer.current = window.setTimeout(() => setToast(''), 4000);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  const library = useLibrary(notify);
  const panels = usePanelWidths();
  const openDrawer = drawer && !panels.docked[drawer] ? drawer : null;
  const visible = {
    library: panels.docked.library ? dockedOpen.library : openDrawer === 'library',
    notes: panels.docked.notes ? dockedOpen.notes : openDrawer === 'notes',
  };
  const layoutStyle = {
    '--library-width': panels.limits.library.width + 'px',
    '--notes-width': panels.limits.notes.width + 'px',
    '--library-column': panels.docked.library && visible.library ? 'var(--library-width)' : '0px',
    '--notes-column': panels.docked.notes && visible.notes ? 'var(--notes-width)' : '0px',
  } as CSSProperties;
  const { session } = library;
  const { library: libraryDocked, notes: notesDocked } = panels.docked;

  useEffect(() => {
    if ((drawer === 'library' && libraryDocked) || (drawer === 'notes' && notesDocked)) setDrawer(null);
  }, [drawer, libraryDocked, notesDocked]);

  function togglePanel(panel: ResizablePanel) {
    if (panels.docked[panel]) {
      setDockedOpen(previous => ({ ...previous, [panel]: !previous[panel] }));
      setDrawer(null);
    } else {
      setDrawer(current => current === panel ? null : panel);
    }
  }

  function closePanel(panel: ResizablePanel) {
    if (panels.docked[panel]) setDockedOpen(previous => ({ ...previous, [panel]: false }));
    else setDrawer(null);
    document.getElementById(`${panel}-toggle`)?.focus();
  }

  function closeDrawer() {
    setDrawer(null);
  }

  function dismissDrawer() {
    if (openDrawer) closePanel(openDrawer);
  }

  function renderLibrary(readingControls?: ReactNode) {
    return (
      <Library books={library.books} sessionOnly={library.sessionOnly} activeId={session?.book.id} readingControls={readingControls}
        visible={visible.library} onClose={() => closePanel('library')}
        onRename={book => setBookAction({ book, kind: 'rename' })}
        onRemove={book => setBookAction({ book, kind: 'remove' })}
        onOpen={book => {
          closeDrawer();
          if (book.id !== session?.book.id) void library.openBook(book);
        }} />
    );
  }

  return (
    <>
      <Header title={session?.book.title} viewSlotRef={setViewSlot} panelsVisible={visible} onTogglePanel={togglePanel}
        importing={library.importing} onImport={file => void library.importFile(file)} />
      <main className="layout" style={layoutStyle} onKeyDown={event => {
        if (!openDrawer || event.key !== 'Escape' || event.defaultPrevented ||
            !(event.target instanceof Element) || !event.target.closest('.panel, .scrim, .panel-resize')) return;
        event.stopPropagation();
        closePanel(openDrawer);
      }}>
        {openDrawer && <button className="scrim" type="button" aria-label="Close side panel" onClick={() => closePanel(openDrawer)} />}
        {session ? (
          <ReadingRoom key={session.key} session={session} renderLibrary={renderLibrary} viewSlot={viewSlot}
            sidebarVisible={visible.notes} onCloseSidebar={() => closePanel('notes')} onCloseDrawer={closeDrawer}
            onDismissDrawer={dismissDrawer}
            notify={notify} onPageSaved={updateLibraryProgress} />
        ) : (
          <>
            {renderLibrary()}
            <section className="reader" aria-label="PDF reader">
              <div className="viewport"><div className="placeholder" role="status">{library.message}</div></div>
            </section>
            <ReaderSidebar visible={visible.notes} onClose={() => closePanel('notes')} />
          </>
        )}
        {visible.library && openDrawer !== 'notes' && <PanelResizeHandle panel="library" {...panels.limits.library} onResize={panels.resize} onCommit={panels.commit} />}
        {visible.notes && <PanelResizeHandle panel="notes" {...panels.limits.notes} onResize={panels.resize} onCommit={panels.commit} />}
      </main>
      {bookAction && <BookDialog action={bookAction} onCancel={() => setBookAction(null)}
        onRename={library.renameBook} onRemove={library.removeBook} />}
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}
