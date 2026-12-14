import type { PDFDocumentProxy } from 'pdfjs-dist';
import { usePdfOutline } from '../hooks/usePdfOutline';
import type { OutlineItem } from '../pdf/outline';
import { outlinePage } from '../pdf/outline';

function OutlineList({ items, onOpen }: {
  items: OutlineItem[];
  onOpen: (dest: NonNullable<OutlineItem['dest']>) => void;
}) {
  return (
    <ul className="outline-list">
      {items.map((item, index) => (
        <li key={index}>
          {item.dest !== null ? (
            <button className="outline-link" type="button"
              onClick={() => { if (item.dest !== null) onOpen(item.dest); }}>{item.title}</button>
          ) : <span className="outline-label">{item.title}</span>}
          {item.items.length > 0 && <OutlineList items={item.items} onOpen={onOpen} />}
        </li>
      ))}
    </ul>
  );
}

export function Contents({ pdf, onNavigate, notify }: {
  pdf: PDFDocumentProxy;
  onNavigate: (page: number) => void;
  notify: (message: string) => void;
}) {
  const outline = usePdfOutline(pdf);

  if (outline.status !== 'ready') {
    return <p className="sidebar-message" role="status">
      {outline.status === 'loading' ? 'Loading contents…' : 'Could not read this PDF’s contents.'}
    </p>;
  }

  if (!outline.items.length) return <p className="sidebar-message">This PDF has no embedded table of contents.</p>;

  return <OutlineList items={outline.items} onOpen={dest => {
    void outlinePage(pdf, dest).then(onNavigate, () => notify('Could not open this section.'));
  }} />;
}
