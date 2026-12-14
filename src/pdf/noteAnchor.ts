import type { HighlightRect, NoteAnchor } from '../model';

export function noteRects(anchor: NoteAnchor): HighlightRect[] {
  return anchor.kind === 'area' ? [anchor.rect] : anchor.rects;
}
