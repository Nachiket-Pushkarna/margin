import { maxZoom, minZoom } from '../hooks/useReaderZoom';
import { Icon } from './Icon';

interface Props {
  zoom: number;
  increase: () => void;
  decrease: () => void;
}

export function ZoomControls({ zoom, increase, decrease }: Props) {
  return (
    <div className="zoom-controls" role="group" aria-label="PDF zoom">
      <button type="button" className="tool" onClick={decrease} disabled={zoom <= minZoom}
        aria-label="Zoom out" title="Zoom out"><Icon name="minus" /></button>
      <output className="zoom-value" aria-label="Current zoom">{Math.round(zoom * 100)}%</output>
      <button type="button" className="tool" onClick={increase} disabled={zoom >= maxZoom}
        aria-label="Zoom in" title="Zoom in"><Icon name="plus" /></button>
    </div>
  );
}
