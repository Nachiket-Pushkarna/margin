import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import type { CSSProperties, Ref } from 'react';
import { TextLayer } from 'pdfjs-dist/legacy/build/pdf.mjs';
import type { Highlight, HighlightRect, MarkerStroke, NoteAnchor, PageNote } from '../model';
import { strokeViewBox } from '../pdf/markerStroke';
import { MarkerInk } from './MarkerInk';
import { MarkerSurface } from './MarkerSurface';
import type { PageFrame } from '../pdf/page';
import { NoteAnchorPreview, PageNoteLayer } from './PageNoteLayer';
import { NoteAreaSurface } from './NoteAreaSurface';

interface Props {
  frame: PageFrame;
  marks: Highlight[];
  zoom: number;
  activeId?: number;
  marker?: { sound: boolean; onStroke: (stroke: MarkerStroke, text: string) => void };
  leaving?: boolean;
  sheetRef: Ref<HTMLDivElement>;
  onTextError: (message: string) => void;
  notes: PageNote[];
  activeNoteId?: number;
  notePreview?: NoteAnchor;
  notesDisabled?: boolean;
  onNoteArea?: (rect: HighlightRect) => void;
}

export function PdfSheet({ frame, marks, zoom, activeId, marker, leaving, sheetRef, onTextError,
  notes, activeNoteId, notePreview, notesDisabled, onNoteArea }: Props) {
  const canvasHost = useRef<HTMLDivElement>(null);
  const textHost = useRef<HTMLDivElement>(null);
  const focusedMark = useRef<Element | null>(null);
  const { width, height, scale, userUnit } = frame.view;
  const displayScale = zoom / frame.zoom;
  const aspect = height / width;
  const pageMarks = marks.filter(mark => mark.page === frame.number);
  const pageNotes = useMemo(() => notes.filter(note => note.page === frame.number), [notes, frame.number]);
  const activeStroke = pageMarks.find(mark => mark.id === activeId)?.stroke;
  const style = {
    width, height, left: -frame.crop * width * displayScale, transform: 'scale(' + displayScale + ')', '--scale-factor': scale, '--total-scale-factor': scale * userUnit,
    '--scale-round-x': '1px', '--scale-round-y': '1px',
  } as CSSProperties;

  useLayoutEffect(() => {
    const host = canvasHost.current;
    if (!host) return;
    host.append(frame.canvas);
    return () => frame.canvas.remove();
  }, [frame]);

  useEffect(() => {
    const container = textHost.current;
    if (!container || leaving) return;
    let active = true;
    const layer = new TextLayer({
      textContentSource: frame.page.streamTextContent(),
      container,
      viewport: frame.view,
    });
    void layer.render().catch(() => {
      if (active) onTextError('Text selection is unavailable on this page.');
    });
    return () => {
      active = false;
      layer.cancel();
      container.replaceChildren();
    };
  }, [frame, leaving, onTextError]);

  useEffect(() => {
    const mark = focusedMark.current;
    const viewport = mark?.closest('.viewport');
    if (mark && viewport &&
        (viewport.scrollHeight > viewport.clientHeight + 2 || viewport.scrollWidth > viewport.clientWidth + 2)) {
      mark.scrollIntoView({ block: 'center', inline: 'center' });
    }
  }, [activeId, frame]);

  return (
    <div ref={sheetRef} className={'sheet' + (leaving ? ' leaving' : '')}
      style={{ width: width * (1 - 2 * frame.crop) * displayScale, height: height * displayScale }}
      inert={leaving} aria-hidden={leaving || undefined} aria-label={'Page ' + frame.number}>
      <div className="sheet-content" style={style}>
        <div className="canvas-host" ref={canvasHost} />
        <div className="highlight-layer" aria-hidden="true">
          {pageMarks.map(mark =>
            mark.rects.map(({ x, y, w, h }, index) => (
              <span key={mark.id + ':' + index} className={'ink ' + mark.color + (activeId === mark.id ? ' pulse' : '')}
                ref={activeId === mark.id && index === 0 ? node => { focusedMark.current = node; } : undefined}
                style={{ left: x * 100 + '%', top: y * 100 + '%', width: w * 100 + '%', height: h * 100 + '%' }} />
            ))
          )}
          {pageMarks.some(mark => mark.stroke) && (
            <svg className="marker-ink-layer" viewBox={strokeViewBox(aspect)}>
              {pageMarks.map(mark => mark.stroke && <MarkerInk key={mark.id} stroke={mark.stroke}
                aspect={aspect} color={mark.color} active={activeId === mark.id} />)}
            </svg>
          )}
          {activeStroke?.points[0] && <span className="marker-scroll-anchor"
            ref={node => { focusedMark.current = node; }}
            style={{ left: activeStroke.points[0].x * 100 + '%', top: activeStroke.points[0].y * 100 + '%' }} />}
        </div>
        <div className="textLayer" ref={textHost} />
        {pageNotes.length > 0 && <PageNoteLayer notes={pageNotes} crop={frame.crop} activeId={activeNoteId}
          disabled={!!(leaving || notesDisabled || marker || onNoteArea)} />}
        {notePreview && <div className="note-preview"><NoteAnchorPreview anchor={notePreview} /></div>}
        {!leaving && marker && <MarkerSurface aspect={aspect} {...marker} />}
        {!leaving && onNoteArea && <NoteAreaSurface onSelect={onNoteArea} />}
      </div>
      <div className="fold" aria-hidden="true" />
    </div>
  );
}
