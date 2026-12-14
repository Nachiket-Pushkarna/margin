import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { Header } from './components/ReaderPanels';
import { ReaderSidebar } from './components/ReaderSidebar';
import type { Panel } from './components/ReaderPanels';
import { BookDialog } from './components/BookDialog';
import type { BookAction } from './components/BookDialog';
import { Library } from './components/Library';
import { PanelResizeHandle } from './components/PanelResizeHandle';
import { usePanelWidths } from './hooks/usePanelWidths';
import type { CSSProperties, ReactNode } from 'react';
import { ReadingRoom } from './components/ReadingRoom';
import { useLibrary } from './hooks/useLibrary';

export function App() {
  const [panel, setPanel] = useState<Panel>(null);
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
  const layoutStyle = {
    '--library-width': panels.limits.library.width + 'px',
    '--notes-width': panels.limits.notes.width + 'px',
  } as CSSProperties;
  const { session } = library;

  function renderLibrary(readingControls?: ReactNode) {
    return (
      <Library books={library.books} sessionOnly={library.sessionOnly} activeId={session?.book.id} readingControls={readingControls}
        onRename={book => setBookAction({ book, kind: 'rename' })}
        onRemove={book => setBookAction({ book, kind: 'remove' })}
        onOpen={book => {
          setPanel(null);
          if (book.id !== session?.book.id) void library.openBook(book);
        }} />
    );
  }

  return (
    <>
      <Header title={session?.book.title} viewSlotRef={setViewSlot} panel={panel} onPanel={setPanel}
        importing={library.importing} onImport={file => void library.importFile(file)} />
      <main className="layout" data-panel={panel ?? undefined} style={layoutStyle}>
        {panel && <button className="scrim" type="button" aria-label="Close side panel" onClick={() => setPanel(null)} />}
        {session ? (
          <ReadingRoom key={session.key} session={session} renderLibrary={renderLibrary} viewSlot={viewSlot} onPanel={setPanel}
            notify={notify} onPageSaved={updateLibraryProgress} />
        ) : (
          <>
            {renderLibrary()}
            <section className="reader" aria-label="PDF reader">
              <div className="viewport"><div className="placeholder" role="status">{library.message}</div></div>
            </section>
            <ReaderSidebar />
          </>
        )}
        <PanelResizeHandle panel="library" {...panels.limits.library} onResize={panels.resize} onCommit={panels.commit} />
        <PanelResizeHandle panel="notes" {...panels.limits.notes} onResize={panels.resize} onCommit={panels.commit} />
      </main>
      {bookAction && <BookDialog action={bookAction} onCancel={() => setBookAction(null)}
        onRename={library.renameBook} onRemove={library.removeBook} />}
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}
