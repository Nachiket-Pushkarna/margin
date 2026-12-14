import { useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import type { HighlightRect } from '../model';
import { NoteOutline } from './PageNoteLayer';

function visiblePoint(event: PointerEvent<HTMLDivElement>) {
  const surface = event.currentTarget;
  const bounds = surface.getBoundingClientRect();
  const sheet = surface.closest('.sheet')!.getBoundingClientRect();
  const viewport = surface.closest('.viewport')!.getBoundingClientRect();
  const x = Math.max(sheet.left, viewport.left, Math.min(sheet.right, viewport.right, event.clientX));
  const y = Math.max(sheet.top, viewport.top, Math.min(sheet.bottom, viewport.bottom, event.clientY));
  return { x: (x - bounds.left) / bounds.width, y: (y - bounds.top) / bounds.height };
}

export function NoteAreaSurface({ onSelect }: { onSelect: (rect: HighlightRect) => void }) {
  const start = useRef<{ pointerId: number; point: ReturnType<typeof visiblePoint> } | null>(null);
  const [preview, setPreview] = useState<HighlightRect | null>(null);

  function selection(event: PointerEvent<HTMLDivElement>) {
    const drag = start.current;
    if (drag?.pointerId !== event.pointerId) return;
    const end = visiblePoint(event);
    const { x, y } = drag.point;
    return { x: Math.min(x, end.x), y: Math.min(y, end.y), w: Math.abs(end.x - x), h: Math.abs(end.y - y) };
  }

  function cancel() {
    start.current = null;
    setPreview(null);
  }

  return (
    <div className="note-area-surface" aria-hidden="true" onPointerDown={event => {
      if (!event.isPrimary) { cancel(); return; }
      if (event.button !== 0 || start.current) return;
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      start.current = { pointerId: event.pointerId, point: visiblePoint(event) };
    }} onPointerMove={event => {
      const rect = selection(event);
      if (rect) setPreview(rect);
    }} onPointerUp={event => {
      const rect = selection(event);
      if (!rect) return;
      const box = event.currentTarget.getBoundingClientRect();
      cancel();
      if (rect.w * box.width >= 8 && rect.h * box.height >= 8) onSelect(rect);
    }} onPointerCancel={cancel} onLostPointerCapture={event => {
      if (event.pointerId === start.current?.pointerId) cancel();
    }} onContextMenu={event => event.preventDefault()}>
      {preview && <NoteOutline rect={preview} area />}
    </div>
  );
}
