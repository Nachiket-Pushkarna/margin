import { useEffect, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import type { OutlineItem } from '../pdf/outline';

type Outline =
  | { status: 'loading' | 'error' }
  | { status: 'ready'; items: OutlineItem[] };

export function usePdfOutline(pdf: PDFDocumentProxy): Outline {
  const [outline, setOutline] = useState<Outline>({ status: 'loading' });

  useEffect(() => {
    let active = true;
    void pdf.getOutline().then(
      (items: OutlineItem[] | null) => { if (active) setOutline({ status: 'ready', items: items ?? [] }); },
      () => { if (active) setOutline({ status: 'error' }); },
    );
    return () => { active = false; };
  }, [pdf]);

  return outline;
}
