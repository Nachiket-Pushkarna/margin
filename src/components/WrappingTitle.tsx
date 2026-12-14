import { Fragment } from 'react';

export function WrappingTitle({ title }: { title: string }) {
  return title.split(/([_-]+)/u).map((part, index) => (
    <Fragment key={index}>{part}{index % 2 === 1 && <wbr />}</Fragment>
  ));
}
