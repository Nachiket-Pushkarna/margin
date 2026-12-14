import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist/legacy/build/pdf.mjs';
import worker from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex } from '@noble/hashes/utils.js';

GlobalWorkerOptions.workerSrc = worker;
export const appBase = new URL(import.meta.env.BASE_URL, document.baseURI);

function pdfAsset(directory: string): string {
  const root = import.meta.env.PROD ? 'pdfjs/' : '/node_modules/pdfjs-dist/';
  return new URL(root + directory + '/', appBase).href;
}

export function loadPdf(bytes?: ArrayBuffer) {
  // The only PDF fetched by URL is the sample bundled with the static app.
  const source = bytes
    ? { data: bytes }
    : { url: new URL('paying-attention.pdf', appBase).href, disableRange: true, disableStream: true };
  return getDocument({
    ...source,
    cMapUrl: pdfAsset('cmaps'),
    cMapPacked: true,
    standardFontDataUrl: pdfAsset('standard_fonts'),
    wasmUrl: pdfAsset('wasm'),
    iccUrl: pdfAsset('iccs'),
  });
}

export async function fileId(bytes: ArrayBuffer): Promise<string> {
  // A phone preview over local HTTP does not have Web Crypto's SubtleCrypto.
  const digest = globalThis.crypto?.subtle
    ? new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', bytes))
    : sha256(new Uint8Array(bytes));
  return bytesToHex(digest);
}

export function pdfError(error: unknown): string {
  return error instanceof Error && error.name === 'PasswordException'
    ? 'This PDF is password protected.'
    : 'This PDF could not be opened.';
}
