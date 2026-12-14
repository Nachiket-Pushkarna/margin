import { useEffect, useRef, useState } from 'react';
import { readPanelWidths, savePanelWidths } from '../storage/panelWidths';
import type { PanelWidths, ResizablePanel } from '../storage/panelWidths';

const minimumPanel = 180;
const minimumReader = 320;
const maximumPanel = 540;

function clamp(value: number, min: number, max: number) {
  return Math.round(Math.min(max, Math.max(min, value)));
}

function panelLimits(viewport: number, saved: PanelWidths) {
  const bothDocked = viewport > 1000;
  const libraryDocked = viewport > 650;
  const defaultLibrary = bothDocked ? 252 : libraryDocked ? 207 : 300;
  const defaultNotes = bothDocked ? 264 : 320;
  const drawerMax = Math.min(maximumPanel, Math.floor(viewport * .86));
  const min = Math.min(minimumPanel, drawerMax);
  const available = viewport - minimumReader;
  let library = clamp(saved.library ?? defaultLibrary, min, libraryDocked ? Math.min(maximumPanel, available) : drawerMax);
  let notes = clamp(saved.notes ?? defaultNotes, min, bothDocked ? maximumPanel : drawerMax);

  if (bothDocked && library + notes > available) {
    const fraction = (available - 2 * min) / (library + notes - 2 * min);
    library = Math.floor(min + (library - min) * fraction);
    notes = available - library;
  }

  return {
    library: { width: library, min, max: libraryDocked ? Math.min(maximumPanel, available - (bothDocked ? notes : 0)) : drawerMax },
    notes: { width: notes, min, max: bothDocked ? Math.min(maximumPanel, available - library) : drawerMax },
  };
}

export function usePanelWidths() {
  const [viewport, setViewport] = useState(() => window.innerWidth);
  const [saved, setSaved] = useState(readPanelWidths);
  const pending = useRef(saved);
  const limits = panelLimits(viewport, saved);

  useEffect(() => {
    const resize = () => setViewport(window.innerWidth);
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  function resize(panel: ResizablePanel, width: number, commit: boolean) {
    const { min, max } = limits[panel];
    const next = { ...pending.current };
    // Keep the other visible panel at its current width while this one moves.
    if (viewport > 1000) {
      const other = panel === 'library' ? 'notes' : 'library';
      next[other] = limits[other].width;
    }
    next[panel] = clamp(width, min, max);
    pending.current = next;
    setSaved(next);
    if (commit) savePanelWidths(next);
  }

  const docked = { library: viewport > 650, notes: viewport > 1000 };
  return { limits, docked, resize, commit: () => savePanelWidths(pending.current) };
}
