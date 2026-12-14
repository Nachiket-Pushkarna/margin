import type { PDFPageProxy } from 'pdfjs-dist';

export interface PageFrame {
  key: number;
  number: number;
  zoom: number;
  crop: number;
  page: PDFPageProxy;
  view: ReturnType<PDFPageProxy['getViewport']>;
  canvas: HTMLCanvasElement;
}

interface ViewportSize {
  width: number;
  height: number;
  compact: boolean;
}

export function renderPageFrame(
  page: PDFPageProxy,
  number: number,
  key: number,
  size: ViewportSize,
  fitWidth: boolean,
  zoom: number,
  crop: number,
) {
  const full = page.getViewport({ scale: 1 });
  const width = Math.max(1, size.width - (size.compact ? 20 : 42));
  const height = Math.max(1, size.height - 22);
  const scale = fitWidth || crop > 0 ? Math.min(2, width / (full.width * (1 - 2 * crop)))
    : Math.min(width / full.width, height / full.height, 1.5);
  const view = page.getViewport({ scale: scale * zoom });
  const ratio = Math.min(devicePixelRatio || 1, 2, 4096 / Math.max(view.width, view.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.ceil(view.width * ratio));
  canvas.height = Math.max(1, Math.ceil(view.height * ratio));
  canvas.setAttribute('aria-hidden', 'true');

  const frame: PageFrame = { key, number, zoom, crop, page, view, canvas };
  const task = page.render({ canvas, viewport: view, transform: [ratio, 0, 0, ratio, 0, 0] });
  return { frame, task };
}
