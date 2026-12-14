import { useEffect } from 'react';
import { ArrowDown, ArrowDownRight, ArrowRight, ArrowUpRight, BookOpen, BookOpenCheck,
  Expand, FolderOpen, ListTree, LockKeyhole, Smartphone } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../components/ui/accordion';
import { FeatureDemos } from './FeatureDemos';
import '@fontsource-variable/newsreader/wght.css';
import '@fontsource-variable/newsreader/wght-italic.css';
import './home.css';

const media = import.meta.env.BASE_URL + 'showcase/';

const features = [
  { icon: BookOpenCheck, title: 'Pick up on the same page', text: 'Margin remembers where you stopped in each PDF, so you can get straight back to reading.' },
  { icon: ListTree, title: 'Jump straight to a chapter', text: 'Open Contents to use the chapters and sections that come with the PDF.' },
  { icon: Smartphone, title: 'Keep reading on your phone', text: 'Open Margin from the iPhone home screen, with page-turn arrows within reach at every zoom level.' },
  { icon: Expand, title: 'Zoom into the page', text: 'Fit to width, pan around a diagram, or crop side margins on your phone. Swipe or use the arrows to turn pages with a page-turn animation.' },
  { icon: FolderOpen, title: 'Keep a local library', text: 'Open any PDF from your device. Give it a clearer title in your library, or remove it when you’re done.' },
  { icon: LockKeyhole, title: 'Read privately, even offline', text: 'Your books, notes, and reading history live in this browser. After the first successful load, Margin can open offline.' },
] as const;

function OpenReader({ className, children = 'Open reader' }: { className?: string; children?: string }) {
  return <Button asChild className={className}><a href="#reader">{children}<ArrowUpRight /></a></Button>;
}

function Brand() {
  return <a className="home-brand" href="#home" aria-label="Margin home"><BookOpen />margin<span>.</span></a>;
}

export default function HomePage() {
  useEffect(() => {
    const section = window.location.hash.slice(1);
    if (section === 'demos' || section === 'features') document.getElementById(section)?.scrollIntoView();
  }, []);

  return (
    <div id="home" className="home">
      <header className="home-header home-shell">
        <Brand />
        <nav className="home-nav" aria-label="Homepage">
          <Button asChild variant="ghost"><a href="#demos">Demos</a></Button>
          <Button asChild variant="ghost"><a href="#features">Features</a></Button>
        </nav>
        <OpenReader className="header-open" />
      </header>

      <main>
        <section className="home-hero home-shell" aria-labelledby="home-title">
          <div className="hero-copy">
            <h1 id="home-title">Read closely.<br /><em>Keep what matters.</em></h1>
            <p>Turn your PDFs into a personal reading library. Pick up on the right page, leave notes on the text itself, and take your favorite passages with you.</p>
            <div className="hero-actions">
              <OpenReader className="hero-open">Try it</OpenReader>
              <Button asChild variant="ghost" className="hero-watch"><a href="#demos">Watch the demos <ArrowDown /></a></Button>
            </div>
            <p className="hero-privacy"><LockKeyhole /> No account. No uploads.</p>
          </div>
          <figure className="hero-figure">
            <div className="hero-art">
              <img src={media + 'reader-marked.png'} width={1680} height={1103} fetchPriority="high"
                alt="The Margin PDF reader showing a highlighted passage and the matching entry in the reading sidebar." />
            </div>
            <figcaption>Margin in use <ArrowDownRight /></figcaption>
          </figure>
        </section>

        <FeatureDemos />

        <section className="home-features home-shell" id="features" aria-labelledby="features-title">
          <div className="section-intro">
            <h2 id="features-title">More than a <em>PDF preview.</em></h2>
            <p>A quick preview is fine for checking a document. Margin is built for books you come back to and ideas you want to keep.</p>
          </div>
          <div className="feature-grid">
            {features.map(({ icon: Icon, title, text }) => (
              <Card className="feature-card" key={title}>
                <CardHeader><span className="feature-icon"><Icon /></span><CardTitle><h3>{title}</h3></CardTitle></CardHeader>
                <CardContent><p>{text}</p></CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section className="home-phone home-shell" aria-labelledby="phone-title">
          <div className="phone-art">
            <img src={media + 'reader-phone.png'} width={585} height={1080} loading="lazy" decoding="async"
              alt="Margin's phone layout, with a full-width PDF page and previous and next buttons." />
          </div>
          <div className="section-intro phone-copy">
            <Smartphone />
            <h2 id="phone-title">A reader that <em>fits in your pocket.</em></h2>
            <p>Read on a phone, tablet, or desktop. On iPhone, use Safari’s <strong>Share → Add to Home Screen</strong> to open Margin from its own icon.</p>
            <Accordion type="single" collapsible className="home-faq">
              <AccordionItem value="storage">
                <AccordionTrigger>Where are my books and notes stored?</AccordionTrigger>
                <AccordionContent>They stay in the browser and profile you use to open Margin. Your library is separate on each device. Export Markdown to keep a separate copy of your annotations.</AccordionContent>
              </AccordionItem>
              <AccordionItem value="scans">
                <AccordionTrigger>Can I annotate a scanned PDF?</AccordionTrigger>
                <AccordionContent>Use the note tool to mark a diagram or an area on a scanned page. Selecting and highlighting individual words requires a selectable text layer in the PDF.</AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
        </section>

        <section className="home-final" aria-labelledby="final-title">
          <div className="home-shell">
            <h2 id="final-title">Start with a book.</h2>
            <p>Open your own PDF or try the sample in the library.</p>
            <OpenReader className="hero-open">Try Margin</OpenReader>
          </div>
        </section>
      </main>

      <footer className="home-footer home-shell">
        <Brand /><span>A private PDF reader.</span><a href="#reader">Open reader <ArrowRight /></a>
      </footer>
    </div>
  );
}
