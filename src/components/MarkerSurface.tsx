import { useEffect, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import type { MarkerPoint, MarkerStroke } from '../model';
import { createMarkerSound } from '../audio/markerSound';
import { strokeExcerpt, strokeViewBox } from '../pdf/markerStroke';
import { MarkerInk } from './MarkerInk';

interface Props {
  aspect: number;
  sound: boolean;
  onStroke: (stroke: MarkerStroke, text: string) => void;
}

interface Drag {
  pointerId: number;
  stroke: MarkerStroke;
  last: { x: number; y: number; time: number };
}

function pagePoint(x: number, y: number, box: DOMRect): MarkerPoint {
  return {
    x: Math.max(0, Math.min(1, (x - box.left) / box.width)),
    y: Math.max(0, Math.min(1, (y - box.top) / box.height)),
  };
}

export function MarkerSurface({ aspect, sound, onStroke }: Props) {
  const active = useRef<Drag | null>(null);
  const audio = useRef<ReturnType<typeof createMarkerSound> | null>(null);
  const animation = useRef(0);
  const [preview, setPreview] = useState<MarkerStroke | null>(null);

  useEffect(() => () => {
    cancelAnimationFrame(animation.current);
    audio.current?.dispose();
  }, []);
  useEffect(() => { if (!sound) audio.current?.stop(); }, [sound]);

  function cancel() {
    active.current = null;
    audio.current?.stop();
    cancelAnimationFrame(animation.current);
    animation.current = 0;
    setPreview(null);
  }

  function append(event: PointerEvent<HTMLDivElement>) {
    const drag = active.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const box = event.currentTarget.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const samples = event.nativeEvent.getCoalescedEvents?.() ?? [];
    const events = samples.length ? samples : [event.nativeEvent];
    let speed = 0;
    for (const sample of events) {
      const next = pagePoint(sample.clientX, sample.clientY, box);
      const previous = drag.stroke.points.at(-1);
      if (!previous || (next.x === previous.x && next.y === previous.y)) continue;
      const distance = Math.hypot(sample.clientX - drag.last.x, sample.clientY - drag.last.y);
      if (distance < 1 && event.type !== 'pointerup') continue;
      speed = Math.max(speed, distance / Math.max(4, sample.timeStamp - drag.last.time));
      drag.stroke.points.push(next);
      drag.last = { x: sample.clientX, y: sample.clientY, time: sample.timeStamp };
    }
    if (sound && speed > 0) audio.current?.move(speed);
    if (!animation.current) {
      animation.current = requestAnimationFrame(() => {
        animation.current = 0;
        const stroke = active.current?.stroke;
        if (stroke) setPreview({ ...stroke, points: [...stroke.points] });
      });
    }
  }

  return (
    <div className="marker-surface" aria-hidden="true"
      onPointerDown={event => {
        if (!event.isPrimary) { cancel(); return; }
        if (event.button !== 0 || active.current) return;
        const box = event.currentTarget.getBoundingClientRect();
        if (!box.width || !box.height) return;
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        const stroke: MarkerStroke = {
          points: [pagePoint(event.clientX, event.clientY, box)],
          width: 13 / box.width,
        };
        active.current = {
          stroke, pointerId: event.pointerId,
          last: { x: event.clientX, y: event.clientY, time: event.timeStamp },
        };
        setPreview(stroke);
        if (sound) {
          try {
            audio.current ??= createMarkerSound();
            audio.current.start();
          } catch { /* Drawing still works when audio is unavailable. */ }
        }
      }}
      onPointerMove={append}
      onPointerUp={event => {
        const drag = active.current;
        if (drag?.pointerId !== event.pointerId) return;
        append(event);
        const content = event.currentTarget.parentElement;
        const text = content ? strokeExcerpt(content, drag.stroke) : '';
        cancel();
        onStroke(drag.stroke, text);
      }}
      onPointerCancel={event => { if (active.current?.pointerId === event.pointerId) cancel(); }}
      onLostPointerCapture={event => { if (active.current?.pointerId === event.pointerId) cancel(); }}
      onContextMenu={event => event.preventDefault()}>
      {preview && <svg className="marker-preview" viewBox={strokeViewBox(aspect)} aria-hidden="true">
        <MarkerInk stroke={preview} aspect={aspect} color="yellow" />
      </svg>}
    </div>
  );
}
