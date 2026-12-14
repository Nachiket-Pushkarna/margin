interface BookMetadata {
  id: string;
  title: string;
  pages: number;
}

export interface ImportedBook extends BookMetadata {
  file: Blob;
  diskName?: string;
  sample?: false;
}

export interface SampleBook extends BookMetadata {
  sample: true;
}

export type Book = ImportedBook | SampleBook;

export const sampleBook: SampleBook = {
  id: 'field-notes',
  title: 'The Art of Paying Attention',
  pages: 6,
  sample: true,
};

export const highlightColors = {
  yellow: 'Butter',
  lilac: 'Lilac',
  mint: 'Mint',
  rose: 'Rose',
} as const;

export type HighlightColor = keyof typeof highlightColors;

export interface HighlightRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Passage {
  bookId: string;
  page: number;
  text: string;
  rects: HighlightRect[];
}

export interface MarkerPoint {
  x: number;
  y: number;
}

export interface MarkerStroke {
  points: MarkerPoint[];
  width: number;
}

export interface NewHighlight extends Passage {
  color: HighlightColor;
  stroke?: MarkerStroke;
}

export interface Bookmark {
  bookId: string;
  page: number;
  note: string;
}

export interface Highlight extends NewHighlight {
  id: number;
}

export type NoteAnchor =
  | { kind: 'text'; text: string; rects: HighlightRect[] }
  | { kind: 'area'; rect: HighlightRect };

export interface NewPageNote {
  bookId: string;
  page: number;
  anchor: NoteAnchor;
  text: string;
}

export interface PageNote extends NewPageNote {
  id: number;
}
