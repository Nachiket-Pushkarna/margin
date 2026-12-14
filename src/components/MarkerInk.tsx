import type { HighlightColor, MarkerStroke } from '../model';
import { strokePath } from '../pdf/markerStroke';

interface Props {
  stroke: MarkerStroke;
  aspect: number;
  color: HighlightColor;
  active?: boolean;
}

export function MarkerInk({ stroke, aspect, color, active }: Props) {
  return <path className={'marker-ink ' + color + (active ? ' pulse' : '')}
    d={strokePath(stroke, aspect)} strokeWidth={stroke.width * 1000} />;
}
