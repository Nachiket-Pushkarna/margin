import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { Book } from '../model';
import { readPage } from '../storage/readingPosition';
import { Icon } from './Icon';
import { WrappingTitle } from './WrappingTitle';

interface Props {
  books: Book[];
  sessionOnly: ReadonlySet<string>;
  activeId?: string;
  readingControls?: ReactNode;
  visible: boolean;
  onClose: () => void;
  onOpen: (book: Book) => void;
  onRename: (book: Book) => void;
  onRemove: (book: Book) => void;
}

interface Menu {
  book: Book;
  x: number;
  y: number;
  trigger: HTMLElement;
}

export function Library({ books, sessionOnly, activeId, readingControls, visible, onClose, onOpen, onRename, onRemove }: Props) {
  const [menu, setMenu] = useState<Menu | null>(null);
  const actions = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const node = actions.current;
    if (!visible || !menu || !node) return;
    node.style.left = Math.max(8, Math.min(menu.x, innerWidth - node.offsetWidth - 8)) + 'px';
    node.style.top = Math.max(8, Math.min(menu.y, innerHeight - node.offsetHeight - 8)) + 'px';
    node.querySelector('button')?.focus();
  }, [menu, visible]);

  useEffect(() => { if (!visible) setMenu(null); }, [visible]);

  useEffect(() => {
    if (!menu) return;
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !actions.current?.contains(event.target)) setMenu(null);
    }
    function dismiss() { setMenu(null); }
    document.addEventListener('pointerdown', outside);
    window.addEventListener('resize', dismiss);
    return () => {
      document.removeEventListener('pointerdown', outside);
      window.removeEventListener('resize', dismiss);
    };
  }, [menu]);

  function menuKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.stopPropagation();
      menu?.trigger.focus();
      setMenu(null);
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      event.stopPropagation();
      const items = Array.from(event.currentTarget.querySelectorAll('button'));
      const index = items.findIndex(item => item === document.activeElement);
      const step = event.key === 'ArrowDown' ? 1 : -1;
      items[(index + step + items.length) % items.length]?.focus();
    }
  }

  function choose(action: (book: Book) => void) {
    if (!menu) return;
    menu.trigger.focus();
    setMenu(null);
    action(menu.book);
  }

  return (
    <aside className="library panel" id="libraryPanel" aria-label="Library" hidden={!visible}>
      <div className="panel-heading">
        <h2>Library</h2>
        <div className="panel-heading-actions"><span className="badge">{books.length}</span>
          <button className="tool panel-close" type="button" aria-label="Close Library" title="Close Library" onClick={onClose}>
            <Icon name="close" />
          </button>
        </div>
      </div>
      <div className="books" onScroll={() => setMenu(null)}>
        {!books.length && <p className="library-empty">Open a PDF to start reading.</p>}
        {books.map(book => (
          <div className="book-item" key={book.id} data-current={book.id === activeId || undefined}
            onContextMenu={event => {
              event.preventDefault();
              const trigger = event.currentTarget.querySelector<HTMLElement>('.book-actions');
              if (!trigger) return;
              const rect = trigger.getBoundingClientRect();
              setMenu({ book, x: event.clientX || rect.left, y: event.clientY || rect.bottom, trigger });
            }}>
            <button className="book-row" type="button" aria-current={book.id === activeId || undefined}
              onClick={() => { setMenu(null); onOpen(book); }}>
              <span className={'cover' + (book.sample ? ' sample-cover' : '')}><Icon name="book" /></span>
              <span className="book-info"><strong><WrappingTitle title={book.title} /></strong><small>Page {readPage(book)} of {book.pages}</small>
                {sessionOnly.has(book.id) && <small>Open for this session only</small>}
              </span>
            </button>
            <div className="book-action-buttons">
              <button className="tool book-delete" type="button" aria-label={'Delete ' + book.title + ' from library'}
                title="Delete from library" onClick={() => { setMenu(null); onRemove(book); }}>
                <Icon name="trash" />
              </button>
              <button className="tool book-actions" type="button" aria-label={'Actions for ' + book.title} aria-haspopup="menu"
                aria-expanded={menu?.book.id === book.id} onClick={event => {
                  const trigger = event.currentTarget;
                  const rect = trigger.getBoundingClientRect();
                  setMenu({ book, x: rect.left, y: rect.bottom + 3, trigger });
                }}><Icon name="more" /></button>
            </div>
          </div>
        ))}
      </div>
      {readingControls}
      <div className="library-bottom"><span className="local-dot" /><span>Stored on this device</span></div>
      {visible && menu && createPortal(
        <div className="book-menu" role="menu" aria-label={'Actions for ' + menu.book.title} ref={actions}
          onKeyDown={menuKey} onBlur={event => {
            if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setMenu(null);
          }}>
          <button role="menuitem" type="button" onClick={() => choose(onRename)}><Icon name="pen" />Rename</button>
        </div>, document.body)}
    </aside>
  );
}
