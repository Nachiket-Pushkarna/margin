import { useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './Icon';

export function NotePopover({ text, anchor, pinned, onEnter, onLeave, onClose }: {
  text: string;
  anchor: DOMRect;
  pinned: boolean;
  onEnter: () => void;
  onLeave: () => void;
  onClose: () => void;
}) {
  const popover = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const node = popover.current;
    if (!node) return;
    const gap = 8;
    const { offsetWidth: width, offsetHeight: height } = node;
    const roomBelow = innerHeight - anchor.bottom;
    let left = anchor.left;
    let top = roomBelow >= height + gap || roomBelow >= anchor.top ? anchor.bottom + gap : anchor.top - height - gap;
    if (!pinned && anchor.right + width + gap * 2 <= innerWidth) {
      left = anchor.right + gap;
      top = anchor.top;
    } else if (!pinned && anchor.left >= width + gap * 2) {
      left = anchor.left - width - gap;
      top = anchor.top;
    }
    node.style.left = Math.max(gap, Math.min(innerWidth - width - gap, left)) + 'px';
    node.style.top = Math.max(gap, Math.min(innerHeight - height - gap, top)) + 'px';
  }, [anchor, pinned, text]);

  useLayoutEffect(() => {
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      onClose();
    }
    window.addEventListener('keydown', escape, true);
    return () => window.removeEventListener('keydown', escape, true);
  }, [onClose]);

  return createPortal(
    <div className="page-note-popover" ref={popover} role="region" aria-label="Page note"
      onPointerEnter={onEnter} onPointerLeave={onLeave}>
      <div className="page-note-popover-heading">
        <span><Icon name="note" /> Note</span>
        {pinned && <button className="tool" type="button" aria-label="Close note" onClick={onClose}><Icon name="close" /></button>}
      </div>
      <div className="page-note-text" tabIndex={0}>{text}</div>
    </div>,
    document.body,
  );
}
