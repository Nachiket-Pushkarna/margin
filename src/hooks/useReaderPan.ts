import { useEffect } from 'react';
import type { RefObject } from 'react';

interface Drag {
  pointerId: number;
  x: number;
  y: number;
  left: number;
  top: number;
}

export function useReaderPan(
  viewport: RefObject<HTMLDivElement | null>,
  stage: RefObject<HTMLDivElement | null>,
  enabled: boolean,
  clearSelection: () => void,
) {
  useEffect(() => {
    const viewer = viewport.current;
    const content = stage.current;
    if (!enabled || !viewer || !content) return;

    let drag: Drag | null = null;
    const canPan = () => viewer.scrollWidth > viewer.clientWidth || viewer.scrollHeight > viewer.clientHeight;
    const updateCursor = () => viewer.toggleAttribute('data-can-pan', canPan());
    const resize = new ResizeObserver(updateCursor);
    resize.observe(viewer);
    resize.observe(content);
    updateCursor();

    function start(event: PointerEvent) {
      if (!viewer || drag || event.pointerType !== 'mouse' || event.button !== 0 ||
          event.shiftKey || !canPan() || !(event.target instanceof Element) ||
          event.target.closest('button') || !event.target.closest('.sheet:not(.leaving)')) return;

      event.preventDefault();
      clearSelection();
      viewer.focus({ preventScroll: true });
      viewer.setPointerCapture(event.pointerId);
      drag = {
        pointerId: event.pointerId, x: event.clientX, y: event.clientY,
        left: viewer.scrollLeft, top: viewer.scrollTop,
      };
      viewer.setAttribute('data-panning', '');
    }

    function stop(event?: PointerEvent) {
      if (!viewer || !drag || (event && event.pointerId !== drag.pointerId)) return;
      const { pointerId } = drag;
      drag = null;
      viewer.removeAttribute('data-panning');
      if (viewer.hasPointerCapture(pointerId)) viewer.releasePointerCapture(pointerId);
    }

    function move(event: PointerEvent) {
      if (!viewer || drag?.pointerId !== event.pointerId) return;
      if (!(event.buttons & 1)) {
        stop(event);
        return;
      }
      viewer.scrollLeft = drag.left - (event.clientX - drag.x);
      viewer.scrollTop = drag.top - (event.clientY - drag.y);
    }

    const blur = () => stop();
    viewer.addEventListener('pointerdown', start);
    viewer.addEventListener('pointermove', move);
    viewer.addEventListener('pointerup', stop);
    viewer.addEventListener('pointercancel', stop);
    viewer.addEventListener('lostpointercapture', stop);
    window.addEventListener('blur', blur);

    return () => {
      stop();
      resize.disconnect();
      viewer.removeAttribute('data-can-pan');
      viewer.removeEventListener('pointerdown', start);
      viewer.removeEventListener('pointermove', move);
      viewer.removeEventListener('pointerup', stop);
      viewer.removeEventListener('pointercancel', stop);
      viewer.removeEventListener('lostpointercapture', stop);
      window.removeEventListener('blur', blur);
    };
  }, [viewport, stage, enabled, clearSelection]);
}
