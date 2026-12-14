import type { ImportedBook } from '../model';
import { fileId } from '../pdf/document';

interface FolderPickerWindow extends Window {
  showDirectoryPicker?: (options: { mode: 'readwrite' }) => Promise<FileSystemDirectoryHandle>;
}

function folderPicker() {
  return (window as FolderPickerWindow).showDirectoryPicker;
}

export function canRenameLocalFile(): boolean {
  return window.isSecureContext && typeof folderPicker() === 'function';
}

export function originalFileName(book: ImportedBook): string | undefined {
  return book.diskName ?? (book.file instanceof File ? book.file.name : undefined);
}

function pdfName(title: string): string {
  const name = title.trim().replace(/\.pdf$/i, '');
  if (!name || name.length > 120 || /[<>:"/\\|?*\u0000-\u001f]/u.test(name) ||
      /[ .]$/.test(name) || /^(?:con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\.|$)/i.test(name)) {
    throw new Error('Enter a valid file name without slashes, special characters, or a trailing period.');
  }
  return name + '.pdf';
}

async function findFile(folder: FileSystemDirectoryHandle, name: string): Promise<FileSystemFileHandle | null> {
  try {
    return await folder.getFileHandle(name);
  } catch (error) {
    if (error instanceof DOMException && error.name === 'NotFoundError') return null;
    throw error;
  }
}

interface RenamedPdf {
  name: string;
  file: Blob;
}

export async function renameLocalPdf(book: ImportedBook, title: string): Promise<RenamedPdf | null> {
  const picker = folderPicker();
  const oldName = originalFileName(book);
  if (!picker || !oldName) throw new Error('This browser cannot rename the original PDF.');
  const newName = pdfName(title);
  if (oldName === newName) return { name: oldName, file: book.file };
  if (oldName.toLowerCase() === newName.toLowerCase()) {
    throw new Error('For a change in capitalization, use a temporary name first, then rename it again.');
  }

  let folder: FileSystemDirectoryHandle;
  try {
    folder = await picker.call(window, { mode: 'readwrite' });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return null;
    throw new Error('Choose the PDF’s folder and allow changes to it.');
  }

  const source = await findFile(folder, oldName);
  if (!source) throw new Error('This folder does not contain ' + oldName + '.');
  const original = await source.getFile();
  const bytes = await original.arrayBuffer();
  if (await fileId(bytes) !== book.id) {
    throw new Error('This file differs from the PDF stored in Margin. Reimport the current file first.');
  }
  if (await findFile(folder, newName)) throw new Error('A file named ' + newName + ' already exists in this folder.');

  // Desktop browsers do not reliably expose a native rename for disk files.
  // Keep the original until the replacement closes and its bytes are verified.
  const destination = await folder.getFileHandle(newName, { create: true });
  try {
    const options: FileSystemCreateWritableOptions & { mode: 'exclusive' } = {
      keepExistingData: false,
      mode: 'exclusive',
    };
    const writer = await destination.createWritable(options);
    try {
      if ((await destination.getFile()).size !== 0) {
        throw new Error('A file with the new name appeared in this folder.');
      }
      await writer.write(original);
      await writer.close();
    } catch (error) {
      await writer.abort().catch(() => {});
      throw error;
    }
    const copy = await destination.getFile();
    const currentSource = await folder.getFileHandle(oldName);
    const latest = await currentSource.getFile();
    if (!await source.isSameEntry(currentSource) ||
        latest.size !== original.size || latest.lastModified !== original.lastModified ||
        await fileId(await copy.arrayBuffer()) !== book.id ||
        await fileId(await latest.arrayBuffer()) !== book.id) {
      throw new Error('The PDF changed during the rename.');
    }
    await folder.removeEntry(oldName);
  } catch (error) {
    throw new Error('The rename could not finish. The original was kept. Check the folder for ' + newName + '.', { cause: error });
  }
  return { name: newName, file: new Blob([bytes], { type: 'application/pdf' }) };
}
