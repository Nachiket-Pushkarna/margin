import { Bookmark, Download, Highlighter, NotebookPen } from 'lucide-react';
import { DemoVideo } from './DemoVideo';

const demos = [
  {
    id: 'notes', label: 'Notes', icon: NotebookPen, title: 'Leave a thought where it belongs.',
    copy: 'Select a passage and choose Add note, or draw a box around a diagram. Hover over the marked area to read your note again. On a phone, tap it.',
    steps: ['Select a passage or draw around a diagram', 'Write and save your note', 'Hover or tap to read it again'],
  },
  {
    id: 'highlight', label: 'Highlights', icon: Highlighter, title: 'Mark the line you want to keep.',
    copy: 'Select text and choose a color, or switch to the freehand marker and sweep over the exact spot you want. Open a saved highlight to jump back to its page.',
    steps: ['Select text or turn on the marker', 'Choose a color or draw freehand', 'Revisit it from Highlights'],
  },
  {
    id: 'bookmarks', label: 'Bookmarks', icon: Bookmark, title: 'Save a page worth coming back to.',
    copy: 'Bookmark a page and add a short reminder. Pick the entry in your Bookmarks sidebar to jump back to that page.',
    steps: ['Open Bookmarks and choose Bookmark this page', 'Add an optional reminder and save', 'Open the bookmark to return later'],
  },
  {
    id: 'export', label: 'Markdown', icon: Download, title: 'Take your reading notes with you.',
    copy: 'Export highlights, bookmark notes, and notes attached to the page into one Markdown file. Each entry keeps its page number so you can find the source again.',
    steps: ['Open the reading sidebar', 'Choose Export Markdown', 'Save the file or open it in your notes app'],
  },
] as const;

export function FeatureDemos() {
  return (
    <section id="demos" className="home-demos" aria-labelledby="demos-title">
      <div className="home-shell">
        <div className="section-intro demo-intro">
          <h2 id="demos-title">See it <em>in action.</em></h2>
          <p>Short walkthroughs, from the first mark on the page to the notes you take away.</p>
        </div>
        <div className="demo-list">
          {demos.map(demo => <section key={demo.id} id={`demo-${demo.id}`} className="demo-panel" aria-labelledby={`demo-title-${demo.id}`}>
            <div className="demo-copy">
              <p className="demo-label"><demo.icon />{demo.label}</p>
              <h3 id={`demo-title-${demo.id}`}>{demo.title}</h3>
              <p>{demo.copy}</p>
              <ol>{demo.steps.map(step => <li key={step}>{step}</li>)}</ol>
            </div>
            <DemoVideo id={demo.id} label={demo.label} />
          </section>)}
        </div>
      </div>
    </section>
  );
}
