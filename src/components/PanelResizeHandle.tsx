import { useRef } from 'react';
import type { ResizablePanel } from '../storage/panelWidths';

interface Props {
  panel: ResizablePanel;
  width: number;
  min: number;
  max: number;
  onResize: (panel: ResizablePanel, width: number, commit: boolean) => void;
  onCommit: () => void;
}

export function PanelResizeHandle({ panel, width, min, max, onResize, onCommit }: Props) {
  const drag = useRef<{ pointerId: number; x: number; width: number } | null>(null);
  const direction = panel === 'library' ? 1 : -1;

  return (
    <div
      className={'panel-resize panel-resize-' + panel}
      role="separator"
      tabIndex={0}
      aria-label={panel === 'library' ? 'Resize Library' : 'Resize Highlights'}
      aria-controls={panel === 'library' ? 'libraryPanel' : 'notesPanel'}
      aria-orientation="vertical"
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={width}
      aria-valuetext={width + ' pixels'}
      onPointerDown={event => {
        if (!event.isPrimary || event.button !== 0 || drag.current) return;
        event.preventDefault();
        event.currentTarget.focus({ preventScroll: true });
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { pointerId: event.pointerId, x: event.clientX, width };
      }}
      onPointerMove={event => {
        const start = drag.current;
        if (start?.pointerId !== event.pointerId) return;
        onResize(panel, start.width + (event.clientX - start.x) * direction, false);
      }}
      onPointerUp={event => {
        const start = drag.current;
        if (start?.pointerId !== event.pointerId) return;
        drag.current = null;
        if (event.clientX !== start.x) {
          onResize(panel, start.width + (event.clientX - start.x) * direction, true);
        } else {
          onCommit();
        }
      }}
      onLostPointerCapture={event => {
        if (drag.current?.pointerId !== event.pointerId) return;
        drag.current = null;
        onCommit();
      }}
      onKeyDown={event => {
        const step = event.shiftKey ? 40 : 12;
        const sizes: Record<string, number> = {
          ArrowLeft: width - direction * step,
          ArrowRight: width + direction * step,
          Home: min,
          End: max,
        };
        if (!Object.hasOwn(sizes, event.key)) return;
        const next = sizes[event.key];
        if (next === undefined) return;
        event.preventDefault();
        event.stopPropagation();
        onResize(panel, next, true);
      }}
    ><span aria-hidden="true" /></div>
  );
}
