import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';

export const minZoom = 0.5;
export const maxZoom = 4;

interface Point { x: number; y: number }
interface Anchor {
  pageX: number;
  pageY: number;
  center: Point;
}

type SafariGesture = Event & { scale: number; clientX: number; clientY: number };

export function useReaderZoom(
  viewport: RefObject<HTMLDivElement | null>,
  sheet: RefObject<HTMLDivElement | null>,
) {
  const [zoom, setZoom] = useState(1);
  const [renderZoom, setRenderZoom] = useState(1);
  const currentZoom = useRef(1);
  const anchor = useRef<Anchor | null>(null);
  const timer = useRef<number>(undefined);

  function centerOfViewport(): Point {
    const box = viewport.current?.getBoundingClientRect();
    return box ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : { x: 0, y: 0 };
  }

  function pageAnchor(center: Point): Anchor | null {
    const box = sheet.current?.getBoundingClientRect();
    if (!box?.width || !box.height) return null;
    return { pageX: (center.x - box.left) / box.width, pageY: (center.y - box.top) / box.height, center };
  }

  function applyZoom(next: number, center = centerOfViewport(), fixedAnchor?: Anchor | null) {
    const value = Math.max(minZoom, Math.min(maxZoom, next));
    if (value === currentZoom.current && !fixedAnchor) return;
    anchor.current = fixedAnchor ? { ...fixedAnchor, center } : pageAnchor(center);
    window.getSelection()?.removeAllRanges();
    currentZoom.current = value;
    setZoom(value);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setRenderZoom(value), 160);
    // Moving both fingers together should pan even if the magnification stays the same.
    if (value === zoom && fixedAnchor) restoreAnchor();
  }

  function restoreAnchor() {
    const node = viewport.current;
    const box = sheet.current?.getBoundingClientRect();
    const target = anchor.current;
    if (!node || !box || !target) return;
    anchor.current = null;
    node.scrollLeft += box.left + target.pageX * box.width - target.center.x;
    node.scrollTop += box.top + target.pageY * box.height - target.center.y;
  }

  useLayoutEffect(restoreAnchor, [zoom]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const controls = useRef({ applyZoom, pageAnchor, centerOfViewport });
  useLayoutEffect(() => {
    controls.current = { applyZoom, pageAnchor, centerOfViewport };
  });

  useEffect(() => {
    const node = viewport.current;
    if (!node) return;
    let pinch: { distance: number; zoom: number; anchor: Anchor | null } | null = null;
    let safari: { zoom: number; anchor: Anchor | null } | null = null;

    function pinchGeometry(touches: TouchList) {
      if (touches.length !== 2) return null;
      const a = touches.item(0);
      const b = touches.item(1);
      if (!a || !b) return null;
      return {
        center: { x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 },
        distance: Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)),
      };
    }

    const start = (event: TouchEvent) => {
      const geometry = pinchGeometry(event.touches);
      if (!geometry) return;
      if (event.cancelable) event.preventDefault();
      pinch = { distance: geometry.distance, zoom: currentZoom.current, anchor: controls.current.pageAnchor(geometry.center) };
    };
    const move = (event: TouchEvent) => {
      if (!pinch) return;
      const geometry = pinchGeometry(event.touches);
      if (!geometry) return;
      if (event.cancelable) event.preventDefault();
      controls.current.applyZoom(pinch.zoom * geometry.distance / pinch.distance, geometry.center, pinch.anchor);
    };
    const end = () => { pinch = null; };
    const wheel = (event: WheelEvent) => {
      if ((!event.ctrlKey && !event.metaKey) || !sheet.current || !event.cancelable) return;
      const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16
        : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? node.clientHeight : 1;
      const pixels = event.deltaY * unit;
      if (!pixels) return;
      event.preventDefault();
      // Scale small movements proportionally and limit a single wheel event to one step.
      const steps = Math.max(-1, Math.min(1, -pixels / 100));
      controls.current.applyZoom(currentZoom.current * 1.06 ** steps, {
        x: event.clientX, y: event.clientY,
      });
    };
    const keydown = (event: KeyboardEvent) => {
      if (event.target instanceof Element && event.target.closest('dialog[open], [role="menu"], [role="separator"]')) return;
      if ((!event.ctrlKey && !event.metaKey) || event.altKey) return;
      const key = event.key;
      if (!['+', '=', '-', '0'].includes(key)) return;
      event.preventDefault();
      controls.current.applyZoom(key === '0' ? 1 : currentZoom.current * (key === '-' ? 1 / 1.25 : 1.25));
    };

    const safariStart = (event: Event) => {
      event.preventDefault();
      if (pinch) return;
      const gesture = event as SafariGesture;
      const center = Number.isFinite(gesture.clientX)
        ? { x: gesture.clientX, y: gesture.clientY } : controls.current.centerOfViewport();
      safari = { zoom: currentZoom.current, anchor: controls.current.pageAnchor(center) };
    };
    const safariMove = (event: Event) => {
      event.preventDefault();
      if (!safari || pinch) return;
      const gesture = event as SafariGesture;
      const center = Number.isFinite(gesture.clientX)
        ? { x: gesture.clientX, y: gesture.clientY } : controls.current.centerOfViewport();
      if (Number.isFinite(gesture.scale)) controls.current.applyZoom(safari.zoom * gesture.scale, center, safari.anchor);
    };
    const safariEnd = (event: Event) => {
      event.preventDefault();
      safari = null;
    };

    node.addEventListener('wheel', wheel, { passive: false });
    node.addEventListener('touchstart', start, { passive: false });
    node.addEventListener('touchmove', move, { passive: false });
    node.addEventListener('touchend', end);
    node.addEventListener('touchcancel', end);
    node.addEventListener('gesturestart', safariStart);
    node.addEventListener('gesturechange', safariMove);
    node.addEventListener('gestureend', safariEnd);
    document.addEventListener('keydown', keydown);
    return () => {
      node.removeEventListener('wheel', wheel);
      node.removeEventListener('touchstart', start);
      node.removeEventListener('touchmove', move);
      node.removeEventListener('touchend', end);
      node.removeEventListener('touchcancel', end);
      node.removeEventListener('gesturestart', safariStart);
      node.removeEventListener('gesturechange', safariMove);
      node.removeEventListener('gestureend', safariEnd);
      document.removeEventListener('keydown', keydown);
    };
  }, [viewport, sheet]);

  return {
    zoom,
    renderZoom,
    increase: () => applyZoom(currentZoom.current * 1.25),
    decrease: () => applyZoom(currentZoom.current / 1.25),
    reset: () => applyZoom(1),
  };
}
