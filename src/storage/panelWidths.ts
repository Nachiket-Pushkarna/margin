export type ResizablePanel = 'library' | 'notes';
export type PanelWidths = Partial<Record<ResizablePanel, number>>;

const storageKey = 'margin:panel-widths';

export function readPanelWidths(): PanelWidths {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '{}');
    if (!data || typeof data !== 'object') return {};
    const saved: PanelWidths = {};
    for (const panel of ['library', 'notes'] as const) {
      const width = (data as Record<string, unknown>)[panel];
      if (typeof width === 'number' && Number.isFinite(width) && width > 0) saved[panel] = width;
    }
    return saved;
  } catch {
    return {};
  }
}

export function savePanelWidths(widths: PanelWidths) {
  try { localStorage.setItem(storageKey, JSON.stringify(widths)); }
  catch { /* The panels still work when storage is unavailable. */ }
}
