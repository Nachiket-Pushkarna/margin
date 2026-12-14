import { lazy, Suspense, useEffect, useState } from 'react';

const Reader = lazy(() => import('../App').then(module => ({ default: module.App })));
const HomePage = lazy(() => import('../home/HomePage'));

function isReaderRoute() {
  return window.location.hash === '#reader';
}

export function RouteRoot() {
  const [reading, setReading] = useState(isReaderRoute);

  useEffect(() => {
    const updateRoute = () => setReading(isReaderRoute());
    window.addEventListener('hashchange', updateRoute);
    return () => window.removeEventListener('hashchange', updateRoute);
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = reading ? 'Margin — Reader' : 'Margin — A private PDF reader';
  }, [reading]);

  return reading ? (
    <div className="reader-app">
      <Suspense fallback={<p className="reader-loading" role="status">Opening reader…</p>}>
        <Reader />
      </Suspense>
    </div>
  ) : <Suspense><HomePage /></Suspense>;
}
