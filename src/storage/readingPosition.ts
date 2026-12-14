import { sampleBook } from '../model';
import type { Book } from '../model';

function readValue(key: string): string | null {
  try { return localStorage.getItem('margin:' + key); }
  catch { return null; }
}

function writeValue(key: string, value: string): boolean {
  try {
    localStorage.setItem('margin:' + key, value);
    return true;
  } catch {
    return false;
  }
}

export function readPage(book: Book): number {
  const saved = Number(readValue('page:' + book.id));
  return Number.isInteger(saved) ? Math.min(book.pages, Math.max(1, saved)) : 1;
}

export const maxCrop = 0.2;

export function readCrop(bookId: string) {
  const crop = Number(readValue('crop:' + bookId));
  return Number.isFinite(crop) ? Math.max(0, Math.min(maxCrop, crop)) : 0;
}

export const saveCrop = (bookId: string, crop: number) => writeValue('crop:' + bookId, String(crop));

export const savePage = (bookId: string, page: number) => writeValue('page:' + bookId, String(page));
export const readLastBook = () => readValue('last-book');
export const saveLastBook = (bookId: string) => writeValue('last-book', bookId);
export const saveSampleTitle = (title: string) => writeValue('sample-title', title);
export const hideSample = () => writeValue('sample-hidden', 'true');

export function readSample(): Book[] {
  if (readValue('sample-hidden') === 'true') return [];
  const title = readValue('sample-title') ?? sampleBook.title;
  return [{ ...sampleBook, title }];
}
