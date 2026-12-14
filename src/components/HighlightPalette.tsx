import { useLayoutEffect, useRef } from 'react';
import { highlightColors } from '../model';
import type { HighlightColor } from '../model';
import type { SelectionPreview } from '../pdf/selection';
import { Icon } from './Icon';

const colors = Object.keys(highlightColors) as HighlightColor[];

interface Props {
  selection: SelectionPreview;
  viewport: HTMLDivElement | null;
  onColor?: (color: HighlightColor) => void;
  onNote?: () => void;
}

export function HighlightPalette({ selection, viewport, onColor, onNote }: Props) {
  const palette = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = palette.current;
    if (!node || !viewport) return;
    const { anchor } = selection;
    const container = viewport.getBoundingClientRect();
    const { offsetWidth: width, offsetHeight: height } = node;
    const x = Math.max(10, Math.min(innerWidth - width - 10, anchor.left + (anchor.width - width) / 2));
    const below = matchMedia('(pointer: coarse)').matches || anchor.top - height - 12 < container.top;
    const y = below ? anchor.bottom + 16 : anchor.top - height - 12;
    node.style.left = x + 'px';
    node.style.top = Math.max(container.top + 8, Math.min(container.bottom - height - 8, y)) + 'px';
  }, [selection, viewport]);

  return (
    <div className="palette" role="group" aria-label="Selected text actions" ref={palette}>
      {onColor && colors.map(color => (
        <button className={'swatch ' + color} type="button" key={color}
          aria-label={'Highlight in ' + highlightColors[color]} title={highlightColors[color]}
          onPointerDown={event => event.preventDefault()} onClick={() => onColor(color)} />
      ))}
      {onNote && <button className="tool palette-note" type="button" onPointerDown={event => event.preventDefault()}
        onClick={onNote}><Icon name="note" />Add note</button>}
    </div>
  );
}
