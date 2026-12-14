import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';

interface Options {
  viewport: RefObject<HTMLDivElement | null>;
  hasSelection: boolean;
  disableSwipe: boolean;
  onStep: (step: number) => void;
  onEscape: () => void;
}

export function useReaderGestures({ viewport, hasSelection, disableSwipe, onStep, onEscape }: Options) {
  const handlers = useRef({ hasSelection, disableSwipe, onStep, onEscape });
  useEffect(() => {
    handlers.current = { hasSelection, disableSwipe, onStep, onEscape };
  }, [hasSelection, disableSwipe, onStep, onEscape]);

  useEffect(() => {
    const node = viewport.current;
    if (!node) return;
    let origin: { x: number; y: number; time: number } | null = null;
    const start = (event: TouchEvent) => {
      const touch = event.changedTouches[0];
      origin = touch && !handlers.current.disableSwipe && event.touches.length === 1 && node.scrollWidth <= node.clientWidth + 2 && !handlers.current.hasSelection
        ? { x: touch.clientX, y: touch.clientY, time: performance.now() } : null;
    };
    const end = (event: TouchEvent) => {
      const touch = event.changedTouches[0];
      const first = origin;
      origin = null;
      if (!first || !touch || node.scrollWidth > node.clientWidth + 2 || performance.now() - first.time > 550 || !window.getSelection()?.isCollapsed) return;
      const dx = touch.clientX - first.x;
      const dy = touch.clientY - first.y;
      if (Math.abs(dx) > 58 && Math.abs(dx) > 1.6 * Math.abs(dy)) handlers.current.onStep(dx < 0 ? 1 : -1);
    };
    const cancel = () => { origin = null; };
    const keydown = (event: KeyboardEvent) => {
      if (event.target instanceof Element && event.target.closest('dialog[open], [role="menu"], [role="separator"], [role="tablist"]')) return;
      if (event.key === 'Escape') {
        handlers.current.onEscape();
        return;
      }
      const editing = event.target instanceof Element && event.target.closest('input, textarea, [contenteditable]');
      if (editing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || handlers.current.hasSelection) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        handlers.current.onStep(event.key === 'ArrowRight' ? 1 : -1);
      }
    };
    document.addEventListener('keydown', keydown);
    node.addEventListener('touchstart', start, { passive: true });
    node.addEventListener('touchend', end, { passive: true });
    node.addEventListener('touchcancel', cancel, { passive: true });
    return () => {
      document.removeEventListener('keydown', keydown);
      node.removeEventListener('touchstart', start);
      node.removeEventListener('touchend', end);
      node.removeEventListener('touchcancel', cancel);
    };
  }, [viewport]);
}
