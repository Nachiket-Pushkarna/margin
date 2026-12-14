import type { Passage } from '../model';

export interface SelectionPreview {
  passage: Passage;
  anchor: DOMRect;
}

export function readSelection(sheet: HTMLElement, bookId: string, page: number): SelectionPreview | null {
  const selection = window.getSelection();
  const content = sheet.querySelector('.sheet-content');
  const layer = content?.querySelector('.textLayer');
  if (!content || !layer || !selection?.rangeCount || selection.isCollapsed ||
      !layer.contains(selection.anchorNode) || !layer.contains(selection.focusNode)) return null;

  const text = selection.toString().replace(/\s+/g, ' ').trim();
  if (!text) return null;

  const bounds = content.getBoundingClientRect();
  const visiblePage = sheet.getBoundingClientRect();
  const range = selection.getRangeAt(0);
  const rects = Array.from(range.getClientRects()).flatMap(rect => {
    const x = Math.max(visiblePage.left, rect.left);
    const y = Math.max(visiblePage.top, rect.top);
    const w = Math.min(visiblePage.right, rect.right) - x;
    const h = Math.min(visiblePage.bottom, rect.bottom) - y;
    if (w < 1 || h < 1) return [];
    return [{ x: (x - bounds.left) / bounds.width, y: (y - bounds.top) / bounds.height, w: w / bounds.width, h: h / bounds.height }];
  });
  return rects.length ? { passage: { bookId, page, text, rects }, anchor: range.getBoundingClientRect() } : null;
}
