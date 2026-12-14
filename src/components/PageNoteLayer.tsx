import { useEffect, useMemo, useRef, useState } from 'react';
import type { HighlightRect, NoteAnchor, PageNote } from '../model';
import { noteRects } from '../pdf/noteAnchor';
import { NotePopover } from './NotePopover';

function rectStyle({ x, y, w, h }: HighlightRect) {
  return { left: x * 100 + '%', top: y * 100 + '%', width: w * 100 + '%', height: h * 100 + '%' };
}

export function NoteOutline({ rect, area }: { rect: HighlightRect; area: boolean }) {
  return <span className={'note-outline' + (area ? ' note-outline-area' : '')} aria-hidden="true"
    style={rectStyle(rect)} />;
}

export function NoteAnchorPreview({ anchor }: { anchor: NoteAnchor }) {
  return noteRects(anchor).map((rect, index) => <NoteOutline key={index} rect={rect} area={anchor.kind === 'area'} />);
}

interface Preview {
  id: number;
  anchor: DOMRect;
  pinned: boolean;
}

export function PageNoteLayer({ notes, crop, activeId, disabled }: {
  notes: PageNote[];
  crop: number;
  activeId?: number;
  disabled: boolean;
}) {
  const layerRef = useRef<HTMLDivElement>(null);
  const timer = useRef<number>(undefined);
  const [preview, setPreview] = useState<Preview>();
  const currentNote = !disabled && notes.find(note => note.id === preview?.id);
  const anchors = useMemo(() => notes.map(note => ({ note, rects: noteRects(note.anchor).flatMap(rect => {
    const x = Math.max(crop, rect.x);
    const w = Math.min(1 - crop, rect.x + rect.w) - x;
    return w > 0 ? [{ ...rect, x, w }] : [];
  }) })), [notes, crop]);

  function cancelClose() {
    window.clearTimeout(timer.current);
    timer.current = undefined;
  }

  function scheduleClose() {
    if (timer.current !== undefined) return;
    timer.current = window.setTimeout(() => {
      timer.current = undefined;
      setPreview(current => current?.pinned ? current : undefined);
    }, 300);
  }

  useEffect(() => {
    if (disabled) {
      setPreview(undefined);
      return;
    }
    const layer = layerRef.current;
    const content = layer?.parentElement;
    const viewport = content?.closest('.viewport');
    if (!layer || !content || !viewport) return;
    let touch: { id: number; x: number; y: number } | undefined;
    // Prefer the more precise note when a text annotation sits inside an area note.
    const hitOrder = [...anchors].sort((a, b) => Number(a.note.anchor.kind === 'area') - Number(b.note.anchor.kind === 'area') || b.note.id - a.note.id);

    function findAnchor(event: PointerEvent) {
      const box = layer?.getBoundingClientRect();
      if (!box?.width || !box.height) return;
      const x = (event.clientX - box.left) / box.width;
      const y = (event.clientY - box.top) / box.height;
      for (const { note, rects } of hitOrder) {
        const rect = rects.find(rect => x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h);
        if (!rect) continue;
        const left = Math.max(box.left + rect.x * box.width, 0);
        const top = Math.max(box.top + rect.y * box.height, 0);
        const right = Math.min(box.left + (rect.x + rect.w) * box.width, window.innerWidth);
        const bottom = Math.min(box.top + (rect.y + rect.h) * box.height, window.innerHeight);
        return { id: note.id, anchor: new DOMRect(left, top, right - left, bottom - top) };
      }
    }

    function move(event: PointerEvent) {
      if (event.pointerType !== 'mouse' || event.buttons) return;
      const match = window.getSelection()?.isCollapsed ? findAnchor(event) : undefined;
      if (!match) { scheduleClose(); return; }
      cancelClose();
      setPreview(current => current?.pinned || current?.id === match.id ? current : { ...match, pinned: false });
    }

    function start(event: PointerEvent) {
      if (!event.isPrimary) { touch = undefined; return; }
      if (event.pointerType === 'mouse') { dismiss(); return; }
      touch = { id: event.pointerId, x: event.clientX, y: event.clientY };
    }

    function end(event: PointerEvent) {
      const origin = touch;
      touch = undefined;
      if (origin?.id !== event.pointerId || Math.hypot(event.clientX - origin.x, event.clientY - origin.y) > 8 ||
          !window.getSelection()?.isCollapsed) return;
      const match = findAnchor(event);
      setPreview(current => match && current?.id !== match.id ? { ...match, pinned: true } : undefined);
    }

    const cancelTouch = () => { touch = undefined; };
    function dismiss() { cancelClose(); setPreview(undefined); }
    function outside(event: PointerEvent) {
      if (event.target instanceof Element && !event.target.closest('.page-note-popover') && !content?.contains(event.target)) dismiss();
    }

    content.addEventListener('pointermove', move);
    content.addEventListener('pointerleave', scheduleClose);
    content.addEventListener('pointerdown', start);
    content.addEventListener('pointerup', end);
    content.addEventListener('pointercancel', cancelTouch);
    viewport.addEventListener('scroll', dismiss, { passive: true });
    window.addEventListener('resize', dismiss);
    document.addEventListener('pointerdown', outside);
    return () => {
      cancelClose();
      content.removeEventListener('pointermove', move);
      content.removeEventListener('pointerleave', scheduleClose);
      content.removeEventListener('pointerdown', start);
      content.removeEventListener('pointerup', end);
      content.removeEventListener('pointercancel', cancelTouch);
      viewport.removeEventListener('scroll', dismiss);
      window.removeEventListener('resize', dismiss);
      document.removeEventListener('pointerdown', outside);
    };
  }, [anchors, disabled]);

  return (
    <div className="page-note-layer" ref={layerRef} inert={disabled}>
      {anchors.map(({ note, rects }) => (
        <div key={note.id} className="page-note-anchor" data-area={note.anchor.kind === 'area' || undefined}
          data-active={note.id === activeId || note.id === preview?.id || undefined}>
          {rects.map((rect, index) => <span key={index} className="page-note-mark" aria-hidden="true" style={rectStyle(rect)} />)}
          <button className="page-note-target" type="button" data-note-id={note.id}
            style={rectStyle(rects[0] ?? { x: crop, y: noteRects(note.anchor)[0]?.y ?? 0, w: 0, h: .02 })}
            aria-label={'Show note: ' + note.text} aria-expanded={note.id === preview?.id && !!currentNote}
            onClick={event => {
              const anchor = event.currentTarget.getBoundingClientRect();
              setPreview(current => current?.id === note.id ? undefined : { id: note.id, anchor, pinned: true });
            }} />
        </div>
      ))}
      {currentNote && preview && <NotePopover text={currentNote.text} anchor={preview.anchor} pinned={preview.pinned}
        onEnter={cancelClose} onLeave={scheduleClose} onClose={() => setPreview(undefined)} />}
    </div>
  );
}
