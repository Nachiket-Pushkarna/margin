import { useState } from 'react';
import { Icon } from './Icon';

interface Props {
  page?: number;
  target?: number;
  total?: number;
  onNavigate?: (page: number) => void;
}

export function PageControls({ page, target, total, onNavigate }: Props) {
  const [entry, setEntry] = useState<string | null>(null);
  return (
    <nav className="navigation" aria-label="Page navigation">
      <div className="nav-inner">
        <button className="tool turn" type="button" aria-label="Previous page" disabled={!target || target <= 1}
          onClick={() => { if (target) onNavigate?.(target - 1); }}><Icon name="left" /></button>
        <form className="page-form" onSubmit={event => {
          event.preventDefault();
          if (entry?.trim()) onNavigate?.(Number(entry));
          event.currentTarget.querySelector('input')?.blur();
        }}>
          <input aria-label="Page number" inputMode="numeric" pattern="[0-9]+" autoComplete="off"
            disabled={!total} value={entry ?? target ?? 1} onBlur={() => setEntry(null)}
            onChange={event => setEntry(event.target.value)} />
          <span className="slash">/</span><span>{total ?? '–'}</span>
        </form>
        <button className="tool turn" type="button" aria-label="Next page" disabled={!target || !total || target >= total}
          onClick={() => { if (target) onNavigate?.(target + 1); }}><Icon name="right" /></button>
      </div>
      <div className="progress" aria-hidden="true"><span style={{ width: total ? 100 * (page ?? 0) / total + '%' : 0 }} /></div>
      <span className="sr-only" aria-live="polite">{page && 'Page ' + page + ' of ' + total}</span>
    </nav>
  );
}
