import { useEffect, useId, useRef, useState } from 'react';
import type { ComponentProps } from 'react';
import { Icon } from './Icon';
import { ZoomControls } from './ZoomControls';

interface Props {
  zoom: ComponentProps<typeof ZoomControls>;
  fitWidth: boolean;
  onFit: () => void;
  marginCrop?: { value: number; onChange: (value: number) => void };
}

export function ViewControls({ zoom, fitWidth, onFit, marginCrop }: Props) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    function dismissOutside(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener('pointerdown', dismissOutside);
    return () => document.removeEventListener('pointerdown', dismissOutside);
  }, [open]);

  return (
    <div className="view-controls" ref={root}
      onBlur={event => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={event => {
        if (event.key !== 'Escape' || !open) return;
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
        trigger.current?.focus();
      }}>
      <button className="tool view-trigger" type="button" ref={trigger} aria-label="View options"
        title="View options" aria-expanded={open} aria-controls={panelId} onClick={() => setOpen(!open)}>
        <Icon name="view" />
      </button>
      <div className="view-popover" id={panelId} role="group" aria-label="View options" hidden={!open}>
        <ZoomControls {...zoom} />
        {marginCrop && (
          <label className="crop-setting">
            Crop side margins
            <select value={marginCrop.value} onChange={event => marginCrop.onChange(Number(event.target.value))}>
              <option value={0}>Off</option>
              <option value={0.05}>5% each side</option>
              <option value={0.1}>10% each side</option>
              <option value={0.15}>15% each side</option>
              <option value={0.2}>20% each side</option>
            </select>
          </label>
        )}
      </div>
      <button type="button" className="tool view-fit" aria-label="Fit page width" title="Fit page width"
        aria-pressed={fitWidth} onClick={() => { setOpen(false); onFit(); }}>
        <Icon name="expand" />
      </button>
    </div>
  );
}
