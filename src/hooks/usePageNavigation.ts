import { useCallback, useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import type { RenderTask } from 'pdfjs-dist';
import { renderPageFrame } from '../pdf/page';
import type { PageFrame } from '../pdf/page';
import { savePage } from '../storage/readingPosition';
import type { ReadingSession } from './useLibrary';

interface Target {
  number: number;
  highlightId?: number;
  turn: boolean;
  keepScrollPosition?: boolean;
}

interface Display {
  current: PageFrame;
  previous?: PageFrame;
  direction: number;
  highlightId?: number;
  scroll: { top: number; left: number };
}

export function usePageNavigation(
  session: ReadingSession,
  viewport: RefObject<HTMLDivElement | null>,
  notify: (message: string) => void,
  onPageSaved: () => void,
  renderZoom: number,
  crop: number,
) {
  const { pdf, book: { id: bookId } } = session;
  const [target, setTarget] = useState<Target>({ number: session.initialPage, turn: false });
  const [display, setDisplay] = useState<Display>();
  const [fitWidth, setFitWidth] = useState(false);
  const [message, setMessage] = useState('Opening PDF…');
  const [size, setSize] = useState({ width: 0, height: 0, compact: false });
  const current = useRef<PageFrame>(undefined);
  const nextKey = useRef(0);

  useEffect(() => {
    const node = viewport.current;
    if (!node) return;
    let timer: number | undefined;
    const update = () => {
      const next = { width: node.offsetWidth, height: node.offsetHeight, compact: innerWidth <= 600 };
      setSize(previous => previous.width === next.width && previous.height === next.height &&
        previous.compact === next.compact ? previous : next);
    };
    const observer = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = window.setTimeout(update, 125);
    });
    update();
    observer.observe(node);
    return () => {
      observer.disconnect();
      clearTimeout(timer);
    };
  }, [viewport]);

  useEffect(() => {
    if (!size.width || !size.height) return;
    let active = true;
    let task: RenderTask | undefined;

    async function render() {
      try {
        const page = await pdf.getPage(target.number);
        if (!active) return;
        const rendered = renderPageFrame(page, target.number, ++nextKey.current, size, fitWidth, renderZoom, crop);
        task = rendered.task;
        await task.promise;
        if (!active) return;
        const old = current.current;
        const direction = old ? Math.sign(target.number - old.number) : 0;
        const previous = direction && target.turn && !target.keepScrollPosition ? old : undefined;
        current.current = rendered.frame;
        setDisplay({
          current: rendered.frame,
          previous,
          direction,
          highlightId: target.highlightId,
          scroll: {
            top: direction && !target.keepScrollPosition ? 0 : (viewport.current?.scrollTop ?? 0),
            left: viewport.current?.scrollLeft ?? 0,
          },
        });
        if (old?.number !== target.number) {
          if (!savePage(bookId, target.number)) notify('Reading position could not be saved.');
          onPageSaved();
        }
      } catch {
        if (!active) return;
        if (current.current) {
          notify('Could not display page ' + target.number + '.');
        } else {
          setMessage('Could not display this page.');
        }
      }
    }

    void render();
    return () => {
      active = false;
      task?.cancel();
    };
  }, [target, pdf, bookId, size, fitWidth, renderZoom, crop, viewport, notify, onPageSaved]);

  function goTo(number: number, options: { highlightId?: number; keepScrollPosition?: boolean } = {}) {
    const { highlightId, keepScrollPosition } = options;
    if (!Number.isFinite(number)) return;
    const page = Math.max(1, Math.min(session.pdf.numPages, Math.trunc(number)));
    setTarget(previous => previous.number === page && previous.highlightId === highlightId
      ? previous : { number: page, highlightId, turn: true, keepScrollPosition });
    if (page === display?.current.number && highlightId !== undefined) {
      setDisplay(previous => previous && { ...previous, highlightId });
    }
  }

  const finishTurn = useCallback((key: number) => {
    setDisplay(previous => previous?.current.key === key ? { ...previous, previous: undefined } : previous);
  }, []);

  return { target: target.number, display, fitWidth, setFitWidth, message, goTo, finishTurn };
}
