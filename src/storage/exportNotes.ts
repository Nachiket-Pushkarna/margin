import type { Bookmark, Highlight, PageNote } from '../model';

function escapeMarkdown(text: string) {
  return text.replace(/[&<>]/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[character] ?? character)
    .replace(/[\\`*_\[\]#~|!]/g, '\\$&');
}

function quote(text: string) {
  return escapeMarkdown(text).split(/\r?\n/).map(line => '> ' + line).join('\n');
}

export function exportNotes(title: string, marks: Highlight[], bookmarks: Bookmark[], notes: PageNote[]) {
  const sections = ['# ' + escapeMarkdown(title.replace(/\s+/g, ' ').trim())];
  if (marks.length) sections.push('## Highlights', ...[...marks]
    .sort((a, b) => a.page - b.page || a.id - b.id)
    .map(mark => '**Page ' + mark.page + '**\n\n' + quote(mark.text || 'Freehand highlight')));
  if (bookmarks.length) sections.push('## Bookmarks', ...[...bookmarks]
    .sort((a, b) => a.page - b.page)
    .map(item => '**Page ' + item.page + '**' + (item.note ? '\n\n' + quote(item.note) : '')));
  if (notes.length) sections.push('## Notes', ...[...notes]
    .sort((a, b) => a.page - b.page || a.id - b.id)
    .map(note => `**Page ${note.page} · ${note.anchor.kind === 'text' ? 'Text' : 'Area'}**\n\n${quote(note.text)}` +
      (note.anchor.kind === 'text' ? '\n\nSelected text\n\n' + quote(note.anchor.text) : '')));

  const url = URL.createObjectURL(new Blob([sections.join('\n\n') + '\n'], { type: 'text/markdown;charset=utf-8' }));
  const link = document.createElement('a');
  const filename = title.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').slice(0, 100).replace(/[ .]+$/g, '');
  link.href = url;
  link.download = (filename || 'Margin') + '-notes.md';
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
