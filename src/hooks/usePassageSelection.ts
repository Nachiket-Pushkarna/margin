import { useCallback, useEffect, useState } from 'react';
import type { RefObject } from 'react';
import { readSelection } from '../pdf/selection';
import type { SelectionPreview } from '../pdf/selection';

export function usePassageSelection(
  sheet: RefObject<HTMLDivElement | null>,
  viewport: RefObject<HTMLDivElement | null>,
  bookId: string,
  page: number | undefined,
  frameKey: number | undefined,
  enabled: boolean,
) {
  const [saved, setSaved] = useState<{ key: number; preview: SelectionPreview } | null>(null);
  const selection = enabled && saved?.key === frameKey ? saved?.preview ?? null : null;

  const clear = useCallback(() => {
    setSaved(null);
    window.getSelection()?.removeAllRanges();
  }, []);

  useEffect(() => {
    const node = viewport.current;
    if (!node || !enabled || !page || frameKey === undefined) return;
    let timer: number | undefined;
    const update = () => {
      if (!sheet.current) return;
      const preview = readSelection(sheet.current, bookId, page);
      setSaved(preview ? { key: frameKey, preview } : null);
    };
    const schedule = () => {
      clearTimeout(timer);
      timer = window.setTimeout(update, 55);
    };
    document.addEventListener('selectionchange', schedule);
    node.addEventListener('scroll', schedule, { passive: true });
    schedule();
    return () => {
      clearTimeout(timer);
      document.removeEventListener('selectionchange', schedule);
      node.removeEventListener('scroll', schedule);
    };
  }, [bookId, enabled, frameKey, page, sheet, viewport]);

  return { selection, clear };
}
