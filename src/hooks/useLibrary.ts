import { useCallback, useEffect, useRef, useState } from 'react';
import type { PDFDocumentLoadingTask, PDFDocumentProxy } from 'pdfjs-dist';
import type { Book, ImportedBook } from '../model';
import { fileId, loadPdf, pdfError } from '../pdf/document';
import { deleteBook, listBooks, saveBook } from '../storage/database';
import { hideSample, readLastBook, readPage, readSample, saveLastBook, saveSampleTitle } from '../storage/readingPosition';
import { renameLocalPdf } from '../storage/localPdfFile';

export interface ReadingSession {
  key: number;
  book: Book;
  pdf: PDFDocumentProxy;
  initialPage: number;
}

const closePdf = (task: PDFDocumentLoadingTask | null) => {
  if (task) void task.destroy().catch(() => {});
};

export function useLibrary(notify: (message: string) => void) {
  const [books, setBooks] = useState<Book[]>(readSample);
  const library = useRef(books);
  const [session, setSession] = useState<ReadingSession | null>(null);
  const [message, setMessage] = useState('Opening reader…');
  const [importing, setImporting] = useState(false);
  const activeTask = useRef<PDFDocumentLoadingTask | null>(null);
  const importTask = useRef<PDFDocumentLoadingTask | null>(null);
  const request = useRef(0);
  const mounted = useRef(false);
  const ready = useRef<Promise<void>>(Promise.resolve());
  const selectedBook = useRef<string | null>(null);
  const sessionOnly = useRef(new Set<string>());

  function updateBooks(next: Book[]) {
    library.current = next;
    setBooks(next);
  }

  const openBook = useCallback(async (book: Book, prepared?: PDFDocumentLoadingTask) => {
    const key = ++request.current;
    selectedBook.current = book.id;
    closePdf(activeTask.current);
    activeTask.current = prepared ?? null;
    setSession(null);
    setMessage('Opening PDF…');
    try {
      let task = prepared;
      if (!task) {
        const bytes = book.sample ? undefined : await book.file.arrayBuffer();
        if (key !== request.current) return;
        task = activeTask.current = loadPdf(bytes);
      }
      const pdf = await task.promise;
      if (key !== request.current) return;
      setSession({ key, book, pdf, initialPage: readPage(book) });
      saveLastBook(book.id);
    } catch (error) {
      if (key !== request.current) return;
      closePdf(activeTask.current);
      activeTask.current = null;
      setMessage(pdfError(error));
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    const initialRequest = request.current;
    ready.current = listBooks().catch(() => {
      if (mounted.current) notify('Browser storage is unavailable.');
      return [];
    }).then(saved => {
      if (!mounted.current) return;
      const all = [...readSample(), ...saved];
      updateBooks(all);
      if (initialRequest !== request.current) return;
      const first = all.find(book => book.id === readLastBook()) ?? all[0];
      if (first) void openBook(first);
      else setMessage('Open a PDF to start reading.');
    });
    return () => {
      mounted.current = false;
      request.current++;
      closePdf(activeTask.current);
      closePdf(importTask.current);
      activeTask.current = importTask.current = null;
    };
  }, [notify, openBook]);

  async function persistImport(book: ImportedBook) {
    try {
      await saveBook(book);
      sessionOnly.current.delete(book.id);
    } catch (error) {
      sessionOnly.current.add(book.id);
      if (!mounted.current) return;
      if (error instanceof DOMException && error.name === 'QuotaExceededError') {
        notify('This site is out of storage. Free some space or remove an unused book, then reopen this PDF.');
      } else {
        const detail = error instanceof DOMException ? ' (' + error.name + ')' : '';
        notify('Your browser couldn’t save this PDF' + detail + '. Reopen it in a regular Safari tab to retry.');
      }
    }
  }

  async function importFile(file: File) {
    setImporting(true);
    let task: PDFDocumentLoadingTask | null = null;
    try {
      await ready.current;
      const bytes = await file.arrayBuffer();
      const id = await fileId(bytes);
      if (!mounted.current) return;
      const existing = library.current.find(book => book.id === id);
      if (existing) {
        if (!existing.sample && sessionOnly.current.has(id)) await persistImport(existing);
        if (!mounted.current) return;
        await openBook(existing);
        return;
      }
      const snapshot = new Blob([bytes], { type: 'application/pdf' });
      task = importTask.current = loadPdf(bytes);
      const pdf = await task.promise;
      const book: ImportedBook = { id, title: file.name.replace(/\.pdf$/i, ''), pages: pdf.numPages, file: snapshot, diskName: file.name };
      await persistImport(book);
      if (!mounted.current) return;
      updateBooks([...library.current, book]);
      const opening = openBook(book, task);
      task = importTask.current = null;
      await opening;
    } catch (error) {
      if (mounted.current) notify(pdfError(error));
    } finally {
      if (task && importTask.current === task) {
        closePdf(task);
        importTask.current = null;
      }
      if (mounted.current) setImporting(false);
    }
  }

  async function renameBook(book: Book, value: string, renameOriginal: boolean): Promise<boolean> {
    const title = value.trim().replace(/\.pdf$/i, '').trim();
    if (!title) throw new Error('Enter a name for this book.');
    let renamed: Book;
    if (book.sample) {
      if (!saveSampleTitle(title)) throw new Error('Margin could not save the new title.');
      renamed = { ...book, title };
    } else {
      renamed = { ...book, title };
      if (renameOriginal) {
        const result = await renameLocalPdf(book, title);
        if (!result) return false;
        renamed = { ...renamed, file: result.file, diskName: result.name };
      }
      try {
        await saveBook(renamed);
        sessionOnly.current.delete(renamed.id);
      } catch {
        if (!renameOriginal) throw new Error('Margin could not save the new title.');
        notify('The PDF was renamed. Margin could not save the title for the next session.');
      }
    }
    updateBooks(library.current.map(item => item.id === renamed.id ? renamed : item));
    setSession(current => current?.book.id === renamed.id ? { ...current, book: renamed } : current);
    return true;
  }

  async function removeBook(book: Book) {
    if (book.sample) {
      if (!hideSample()) throw new Error('Margin could not remove the sample.');
    } else if (!sessionOnly.current.delete(book.id)) {
      await deleteBook(book.id);
    }
    const remaining = library.current.filter(item => item.id !== book.id);
    updateBooks(remaining);
    if (selectedBook.current !== book.id) return;
    const first = remaining[0];
    if (first) await openBook(first);
    else {
      request.current++;
      closePdf(activeTask.current);
      activeTask.current = null;
      selectedBook.current = null;
      saveLastBook('');
      setSession(null);
      setMessage('Open a PDF to start reading.');
    }
  }

  return { books, session, message, importing, openBook, importFile, renameBook, removeBook, sessionOnly: sessionOnly.current };
}
