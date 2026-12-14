import type { PDFDocumentProxy } from 'pdfjs-dist';

export interface OutlineItem {
  title: string;
  dest: string | unknown[] | null;
  items: OutlineItem[];
}

function isPageRef(value: unknown): value is { num: number; gen: number } {
  return !!value && typeof value === 'object' && 'num' in value && 'gen' in value &&
    typeof value.num === 'number' && typeof value.gen === 'number';
}

export async function outlinePage(pdf: PDFDocumentProxy, dest: NonNullable<OutlineItem['dest']>) {
  const target: unknown[] | null = typeof dest === 'string' ? await pdf.getDestination(dest) : dest;
  const page = target?.[0];
  const index = typeof page === 'number' ? page : isPageRef(page) ? await pdf.getPageIndex(page) : -1;
  if (!Number.isInteger(index) || index < 0 || index >= pdf.numPages) throw new Error('Invalid PDF destination');
  return index + 1;
}
