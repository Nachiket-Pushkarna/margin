import { createRoot } from 'react-dom/client';
import { RouteRoot } from './routes/RouteRoot';
import '@fontsource-variable/geist';
import './style.css';

const root = document.getElementById('app');
if (!root) throw new Error('Missing app root');
createRoot(root).render(<RouteRoot />);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.register(new URL(import.meta.env.BASE_URL + 'sw.js', document.baseURI))
    .catch(error => console.warn('Offline setup failed', error));
}
