const paths = {
  brand: 'M3.5 5.5c3.4-1.1 6.2-.4 8.5 1.5 2.3-1.9 5.1-2.6 8.5-1.5v12c-3.4-1-6.2-.4-8.5 1.5-2.3-1.9-5.1-2.5-8.5-1.5zM12 7v12',
  plus: 'M12 5v14M5 12h14',
  arrow: 'M4 12h15m-6-6 6 6-6 6',
  minus: 'M5 12h14',
  bookmark: 'M6 4h12v16l-6-4-6 4z',
  note: 'M5 4h14v11l-5 5H5zM14 20v-5h5M8 8h8M8 12h5',
  download: 'M12 4v11m-4-4 4 4 4-4M5 17v3h14v-3',
  sound: 'M4 9h4l5-4v14l-5-4H4zm12 0a4 4 0 0 1 0 6m2-8a7 7 0 0 1 0 10',
  mute: 'M4 9h4l5-4v14l-5-4H4zm12 1 4 4m0-4-4 4',
  view: 'M4 7h4m4 0h8M4 17h8m4 0h4M8 4v6m8 4v6',
  more: 'M5 12h.01m6.99 0h.01m6.99 0h.01',
  trash: 'M4 7h16m-13 0 1 13h8l1-13M9 7V4h6v3m-5 3v6m4-6v6',
  book: 'M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm2 0v18m3-13h4m-4 4h4',
  pen: 'm4 15 10-10 5 5L9 20H4zm8-8 5 5M4 20h16',
  highlights: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
  left: 'm14 6-6 6 6 6',
  right: 'm10 6 6 6-6 6',
  close: 'm6 6 12 12M18 6 6 18',
  expand: 'M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4',
};

export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}
