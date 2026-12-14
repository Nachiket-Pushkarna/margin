import { Icon } from './Icon';

interface Props {
  page: number;
  total: number;
  onNavigate: (page: number) => void;
}

export function ReaderPageNavigation({ page, total, onNavigate }: Props) {
  return (
    <nav className="reader-page-navigation" aria-label="Reader page navigation">
      <button className="tool" type="button" aria-label="Previous page" disabled={page <= 1}
        onClick={() => onNavigate(page - 1)}>
        <Icon name="left" />
      </button>
      <button className="tool" type="button" aria-label="Next page" disabled={page >= total}
        onClick={() => onNavigate(page + 1)}>
        <Icon name="right" />
      </button>
    </nav>
  );
}
