import type { MarkerPoint, MarkerStroke } from '../model';

const units = 1000;

export function strokeViewBox(aspect: number) {
  return '0 0 ' + units + ' ' + units * aspect;
}

export function strokePath(stroke: MarkerStroke, aspect: number): string {
  const point = ({ x, y }: MarkerPoint) => (x * units).toFixed(2) + ' ' + (y * units * aspect).toFixed(2);
  const [first, ...remaining] = stroke.points;
  if (!first) return '';
  if (!remaining.length) return 'M ' + point(first) + ' h .001';
  let path = 'M ' + point(first);
  let previous = first;
  for (const next of remaining) {
    const middle = { x: (previous.x + next.x) / 2, y: (previous.y + next.y) / 2 };
    path += ' Q ' + point(previous) + ' ' + point(middle);
    previous = next;
  }
  return path + ' L ' + point(previous);
}

function distanceSquared(x: number, y: number, a: MarkerPoint, b: MarkerPoint) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = dx * dx + dy * dy;
  const t = length ? Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / length)) : 0;
  return (x - a.x - dx * t) ** 2 + (y - a.y - dy * t) ** 2;
}

export function strokeExcerpt(sheet: HTMLElement, stroke: MarkerStroke): string {
  const layer = sheet.querySelector('.textLayer');
  if (!layer) return '';
  const page = sheet.getBoundingClientRect();
  const points = stroke.points.map(({ x, y }) => ({ x: page.left + x * page.width, y: page.top + y * page.height }));
  const [first] = points;
  if (!first) return '';
  const radius = stroke.width * page.width / 2;
  let left = first.x, right = first.x, top = first.y, bottom = first.y;
  for (const { x, y } of points) {
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }

  const hits = (rect: DOMRect) => {
    if (!rect.width || !rect.height) return false;
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    return points.some((point, i) => distanceSquared(x, y, points[i - 1] ?? point, point) <= radius ** 2);
  };
  const range = document.createRange();
  const fragments: string[] = [];
  for (const span of layer.querySelectorAll('span')) {
    const text = span.firstChild;
    if (!(text instanceof Text) || !text.length) continue;
    const rect = span.getBoundingClientRect();
    if (rect.right < left - radius || rect.left > right + radius ||
        rect.bottom < top - radius || rect.top > bottom + radius) continue;

    let fragment = '';
    let offset = 0;
    for (const character of text.data) {
      range.setStart(text, offset);
      offset += character.length;
      range.setEnd(text, offset);
      if (hits(range.getBoundingClientRect())) fragment += character;
      else if (fragment && !fragment.endsWith(' ')) fragment += ' ';
    }
    if (fragment.trim()) fragments.push(fragment.trim());
  }
  return fragments.join(' ').replace(/\s+/g, ' ').slice(0, 240).trim();
}
