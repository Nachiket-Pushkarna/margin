import type { Bookmark, Highlight, ImportedBook, NewHighlight, NewPageNote, PageNote } from '../model';

type Store = 'books' | 'highlights' | 'bookmarks' | 'notes';
type StoredBook = Omit<ImportedBook, 'file'> & { file: Blob | ArrayBuffer };
let database: Promise<IDBDatabase> | undefined;

function openDatabase(): Promise<IDBDatabase> {
  database ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('margin-reader', 3);
    request.onupgradeneeded = event => {
      const db = request.result;
      if (event.oldVersion < 1) {
        db.createObjectStore('books', { keyPath: 'id' });
        const highlights = db.createObjectStore('highlights', { keyPath: 'id', autoIncrement: true });
        highlights.createIndex('bookId', 'bookId');
      }
      if (event.oldVersion < 2) {
        const bookmarks = db.createObjectStore('bookmarks', { keyPath: ['bookId', 'page'] });
        bookmarks.createIndex('bookId', 'bookId');
      }
      if (event.oldVersion < 3) {
        const notes = db.createObjectStore('notes', { keyPath: 'id', autoIncrement: true });
        notes.createIndex('bookId', 'bookId');
      }
    };
    request.onsuccess = () => {
      const db = request.result;
      const forgetConnection = () => { database = undefined; };
      db.onclose = forgetConnection;
      db.onversionchange = () => {
        db.close();
        forgetConnection();
      };
      resolve(db);
    };
    request.onerror = () => {
      database = undefined;
      reject(request.error);
    };
  });
  return database;
}

async function transact<Result>(
  store: Store,
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<Result>,
): Promise<Result> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, mode);
    const request = action(tx.objectStore(store));
    tx.oncomplete = () => resolve(request.result);
    tx.onabort = () => {
      const cause = request.readyState === 'done' ? request.error : null;
      reject(cause && cause.name !== 'AbortError' ? cause : tx.error ?? cause ?? new Error('Storage transaction aborted'));
    };
  });
}

export async function listBooks(): Promise<ImportedBook[]> {
  const books = await transact<StoredBook[]>('books', 'readonly', store => store.getAll());
  return books.map(book => ({
    ...book,
    file: book.file instanceof Blob ? book.file : new Blob([book.file], { type: 'application/pdf' }),
  }));
}

export const deleteBook = (id: string) =>
  transact('books', 'readwrite', store => store.delete(id));

export async function saveBook(book: ImportedBook) {
  // Raw bytes avoid Safari's IndexedDB path for saving and restoring Blobs.
  const record: StoredBook = { ...book, file: await book.file.arrayBuffer() };
  return transact('books', 'readwrite', store => store.put(record));
}
export const listHighlights = (bookId: string): Promise<Highlight[]> =>
  transact('highlights', 'readonly', store => store.index('bookId').getAll(bookId));
export const deleteHighlight = (id: number) =>
  transact('highlights', 'readwrite', store => store.delete(id));

export async function saveHighlight(mark: NewHighlight): Promise<Highlight> {
  const id = await transact('highlights', 'readwrite', store => store.add(mark));
  if (typeof id !== 'number') throw new Error('Invalid highlight key');
  return { ...mark, id };
}

export const listBookmarks = (bookId: string): Promise<Bookmark[]> =>
  transact('bookmarks', 'readonly', store => store.index('bookId').getAll(bookId));
export const saveBookmark = (bookmark: Bookmark) =>
  transact('bookmarks', 'readwrite', store => store.put(bookmark));
export const deleteBookmark = (bookId: string, page: number) =>
  transact('bookmarks', 'readwrite', store => store.delete([bookId, page]));

export const listPageNotes = (bookId: string): Promise<PageNote[]> =>
  transact('notes', 'readonly', store => store.index('bookId').getAll(bookId));
export const deletePageNote = (id: number) =>
  transact('notes', 'readwrite', store => store.delete(id));

export async function savePageNote(note: NewPageNote | PageNote): Promise<PageNote> {
  const id = await transact('notes', 'readwrite', store => 'id' in note ? store.put(note) : store.add(note));
  if (typeof id !== 'number') throw new Error('Invalid note key');
  return { ...note, id };
}
