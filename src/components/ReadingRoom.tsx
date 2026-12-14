import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useHighlights } from '../hooks/useHighlights';
import type { ReadingSession } from '../hooks/useLibrary';
import { usePageNavigation } from '../hooks/usePageNavigation';
import { usePassageSelection } from '../hooks/usePassageSelection';
import { useReaderGestures } from '../hooks/useReaderGestures';
import { useReaderZoom } from '../hooks/useReaderZoom';
import { useReaderPan } from '../hooks/useReaderPan';
import { animatePageTurn } from '../pdf/pageTurn';
import { HighlightPalette } from './HighlightPalette';
import { PdfSheet } from './PdfSheet';
import { ReaderSidebar } from './ReaderSidebar';
import { BookmarkDialog } from './BookmarkDialog';
import { useBookmarks } from '../hooks/useBookmarks';
import { useMobileCrop } from '../hooks/useMobileCrop';
import { exportNotes } from '../storage/exportNotes';
import type { ReactNode } from 'react';
import { PageControls } from './PageControls';
import { ViewControls } from './ViewControls';
import { MarkerControls } from './MarkerControls';
import { ReaderPageNavigation } from './ReaderPageNavigation';
import { Icon } from './Icon';
import { NoteDialog } from './NoteDialog';
import { usePageNotes } from '../hooks/usePageNotes';
import type { NewPageNote, NoteAnchor, PageNote } from '../model';

interface Props {
  session: ReadingSession;
  renderLibrary: (controls: ReactNode) => ReactNode;
  viewSlot: HTMLDivElement | null;
  sidebarVisible: boolean;
  onCloseSidebar: () => void;
  onCloseDrawer: () => void;
  onDismissDrawer: () => void;
  notify: (message: string) => void;
  onPageSaved: () => void;
}

export function ReadingRoom({ session, renderLibrary, viewSlot, sidebarVisible, onCloseSidebar, onCloseDrawer, onDismissDrawer, notify, onPageSaved }: Props) {
  const viewport = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const outgoing = useRef<HTMLDivElement>(null);
  const highlights = useHighlights(session.book.id, notify);
  const bookmarks = useBookmarks(session.book.id, notify);
  const notes = usePageNotes(session.book.id, notify);
  const crop = useMobileCrop(session.book.id, notify);
  const [editingBookmark, setEditingBookmark] = useState<number>();
  const [markerMode, setMarkerMode] = useState(false);
  const [markerSound, setMarkerSound] = useState(true);
  const [selectingNoteArea, setSelectingNoteArea] = useState(false);
  const [noteDraft, setNoteDraft] = useState<NewPageNote | PageNote>();
  const [activeNote, setActiveNote] = useState<PageNote>();
  const [noteJump, setNoteJump] = useState<{ note: PageNote }>();
  const zoom = useReaderZoom(viewport, sheet);
  const { target, display, fitWidth, setFitWidth, message, goTo, finishTurn } =
    usePageNavigation(session, viewport, notify, onPageSaved, zoom.renderZoom, crop.mobile ? crop.crop : 0);
  const frame = display?.current;
  const previous = display?.previous;
  const direction = display?.direction ?? 0;
  const scroll = display?.scroll;
  const { selection, clear } = usePassageSelection(
    sheet, viewport, session.book.id, frame?.number, frame?.key,
    (highlights.ready || notes.ready) && !previous && !markerMode && !selectingNoteArea && !noteDraft,
  );

  useLayoutEffect(() => {
    if (viewport.current && scroll) {
      viewport.current.scrollLeft = scroll.left;
      viewport.current.scrollTop = scroll.top;
    }
  }, [frame, scroll]);

  useLayoutEffect(() => {
    if (!frame || !previous || !sheet.current || !outgoing.current) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !sheet.current.animate) {
      finishTurn(frame.key);
      return;
    }
    const pageIsPanned = !!viewport.current &&
      sheet.current.offsetWidth + 20 > viewport.current.clientWidth;
    const animations = animatePageTurn(sheet.current, outgoing.current, direction, pageIsPanned);
    void Promise.allSettled(animations.map(animation => animation.finished)).then(results => {
      if (results.some(result => result.status === 'fulfilled')) finishTurn(frame.key);
    });
    return () => { animations.forEach(animation => animation.cancel()); };
  }, [frame, previous, direction, finishTurn]);

  useLayoutEffect(() => {
    if (!noteJump || previous || frame?.number !== noteJump.note.page) return;
    const button = sheet.current?.querySelector<HTMLButtonElement>(`[data-note-id="${noteJump.note.id}"]`);
    button?.scrollIntoView({ block: 'center', inline: 'nearest' });
    button?.focus({ preventScroll: true });
    setNoteJump(undefined);
  }, [frame, noteJump, previous]);

  function openNote(note: PageNote) {
    clear();
    setActiveNote(note);
    setNoteDraft(note);
  }

  function startNote(page: number, anchor: NoteAnchor) {
    clear();
    setSelectingNoteArea(false);
    setNoteDraft({ bookId: session.book.id, page, anchor, text: '' });
  }

  function jumpToNote(note: PageNote) {
    clear();
    setSelectingNoteArea(false);
    setMarkerMode(false);
    setActiveNote(note);
    setNoteJump({ note });
    onCloseDrawer();
    goTo(note.page);
  }

  function navigate(number: number, highlightId?: number) {
    clear();
    setNoteJump(undefined);
    setActiveNote(undefined);
    goTo(number, { highlightId });
  }

  function navigateFromReader(number: number) {
    clear();
    setNoteJump(undefined);
    setActiveNote(undefined);
    const viewer = viewport.current;
    const canPan = viewer && (viewer.scrollHeight > viewer.clientHeight + 2 || viewer.scrollWidth > viewer.clientWidth + 2);
    goTo(number, { keepScrollPosition: zoom.zoom > 1 || !!canPan });
  }

  useReaderPan(viewport, stage, !markerMode && !selectingNoteArea, clear);

  useReaderGestures({
    viewport,
    hasSelection: !!selection,
    disableSwipe: markerMode || selectingNoteArea,
    onStep: step => navigate(target + step),
    onEscape: () => {
      if (markerMode) setMarkerMode(false);
      else if (selectingNoteArea) setSelectingNoteArea(false);
      else if (selection) clear();
      else if (activeNote) setActiveNote(undefined);
      else onDismissDrawer();
    },
  });

  return (
    <>
      {renderLibrary(<div className="library-reader-controls">
        <PageControls page={frame?.number} target={target} total={session.pdf.numPages} onNavigate={navigate} />
      </div>)}
      {viewSlot && frame && createPortal(
        <div className="reader-header-tools">
          {highlights.ready && <MarkerControls enabled={markerMode} sound={markerSound}
            onToggle={() => { clear(); setSelectingNoteArea(false); setMarkerMode(value => !value); }}
            onSound={() => setMarkerSound(value => !value)} />}
          {notes.ready && <button type="button" className="tool note-tool" aria-label="Draw an area for a note"
            title={selectingNoteArea ? 'Exit note tool (Esc)' : 'Drag around an area to add a note'}
            aria-pressed={selectingNoteArea} onClick={() => {
              clear();
              setMarkerMode(false);
              setSelectingNoteArea(value => !value);
            }}><Icon name="note" /></button>}
          <ViewControls zoom={{ zoom: zoom.zoom, increase: zoom.increase, decrease: zoom.decrease }}
            fitWidth={fitWidth} onFit={() => { clear(); zoom.reset(); setFitWidth(value => !value); }}
            marginCrop={crop.mobile ? { value: crop.crop, onChange: value => { clear(); crop.setCrop(value); } } : undefined} />
        </div>,
        viewSlot,
      )}
      <section className="reader" aria-label="PDF reader">
        <div className="viewport" tabIndex={0} aria-label="PDF page" ref={viewport}>
          <div className="stage" ref={stage}>
            {previous && <PdfSheet key={previous.key} frame={previous} marks={highlights.marks} zoom={zoom.zoom}
              sheetRef={outgoing} onTextError={notify} notes={notes.entries} leaving />}
            {frame && <PdfSheet key={frame.key} frame={frame} marks={highlights.marks} zoom={zoom.zoom} activeId={display.highlightId}
              sheetRef={sheet} onTextError={notify}
              notes={notes.entries} activeNoteId={activeNote?.id} notesDisabled={!!(previous || noteDraft)}
              notePreview={noteDraft?.page === frame.number && !('id' in noteDraft) ? noteDraft.anchor : undefined}
              onNoteArea={selectingNoteArea && !previous ? rect => startNote(frame.number, { kind: 'area', rect }) : undefined}
              marker={markerMode && !previous ? { sound: markerSound, onStroke: (stroke, text) => {
                void highlights.add({ bookId: session.book.id, page: frame.number, text, rects: [], color: 'yellow', stroke });
              } } : undefined} />}
          </div>
          {!frame && <div className="placeholder" role="status">{message}</div>}
        </div>
        {frame && session.pdf.numPages > 1 && (
          <ReaderPageNavigation page={target} total={session.pdf.numPages} onNavigate={navigateFromReader} />
        )}
        {selectingNoteArea && <div className="note-area-tip" role="status">Drag around the area you want to note</div>}
      </section>
      <ReaderSidebar visible={sidebarVisible} onClose={onCloseSidebar} pdf={session.pdf} marks={highlights.marks} bookmarks={bookmarks.bookmarks}
        pageNotes={{ entries: notes.entries, activeId: activeNote?.id, onJump: jumpToNote, onEdit: openNote }}
        currentPage={frame?.number} notify={notify}
        onNavigate={(page, highlightId) => { onCloseDrawer(); navigate(page, highlightId); }}
        onRemoveHighlight={mark => void highlights.remove(mark)}
        onEditBookmark={bookmarks.ready ? setEditingBookmark : undefined}
        onRemoveBookmark={page => void bookmarks.remove(page)}
        onExport={highlights.marks.length || bookmarks.bookmarks.length || notes.entries.length
          ? () => exportNotes(session.book.title, highlights.marks, bookmarks.bookmarks, notes.entries) : undefined} />
      {editingBookmark !== undefined && (
        <BookmarkDialog key={editingBookmark} page={editingBookmark}
          initialNote={bookmarks.bookmarks.find(item => item.page === editingBookmark)?.note}
          onClose={() => setEditingBookmark(undefined)} onSave={bookmarks.save} />
      )}
      {noteDraft && <NoteDialog draft={noteDraft} onClose={() => setNoteDraft(undefined)}
        onSave={async draft => { setActiveNote(await notes.save(draft)); notify('Note saved'); }}
        onRemove={async id => {
          await notes.remove(id);
          setActiveNote(undefined);
          notify('Note deleted');
        }} />}
      {selection && <HighlightPalette selection={selection} viewport={viewport.current}
        onNote={notes.ready ? () => {
          const { page, rects, text } = selection.passage;
          startNote(page, { kind: 'text', rects, text });
        } : undefined}
        onColor={highlights.ready ? color => {
          clear();
          void highlights.add({ ...selection.passage, color });
        } : undefined} />}
    </>
  );
}
