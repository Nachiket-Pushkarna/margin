import { WrappingTitle } from './WrappingTitle';

export function BookTitle({ title = 'Reader' }: { title?: string }) {
  return <h1 className="current-title"><WrappingTitle title={title} /></h1>;
}
