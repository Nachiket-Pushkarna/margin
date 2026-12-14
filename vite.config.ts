import { cp, readdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

const pdfAssets = ['cmaps', 'iccs', 'standard_fonts', 'wasm'];

export default defineConfig({
  base: './',
  build: { target: ['safari17', 'chrome111', 'firefox114'] },
  plugins: [tailwindcss(), {
    name: 'offline-reader',
    apply: 'build',
    async writeBundle({ dir }) {
      if (!dir) throw new Error('Offline assets require a build output directory.');
      await Promise.all(pdfAssets.map(folder =>
        cp(resolve('node_modules/pdfjs-dist', folder), resolve(dir, 'pdfjs', folder), { recursive: true })
      ));
      const paths = (await readdir(dir, { recursive: true, withFileTypes: true }))
        .filter(entry => entry.isFile() && entry.name !== 'sw.js')
        .map(entry => resolve(entry.parentPath, entry.name)).sort();
      const root = resolve(dir);
      const hash = createHash('sha256');
      const files = await Promise.all(paths.map(async path => ({
        name: path.slice(root.length + 1).replaceAll('\\', '/'),
        data: await readFile(path),
      })));
      for (const { name, data } of files) hash.update(name).update(data);
      const cache = `margin-${hash.digest('hex').slice(0, 16)}`;
      await writeFile(resolve(dir, 'sw.js'), `
const cacheName = ${JSON.stringify(cache)};
const files = ${JSON.stringify(files.map(file => file.name))};
const urlFor = path => new URL(path, self.registration.scope).href;

async function cachedVideoRange(request, cached, range) {
  const match = /^bytes=(\\d+)-(\\d*)$/.exec(range);
  if (!match) return fetch(request);
  const video = await cached.blob();
  const start = Number(match[1]);
  const end = match[2] ? Math.min(Number(match[2]), video.size - 1) : video.size - 1;
  if (start > end) {
    return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + video.size } });
  }
  return new Response(video.slice(start, end + 1), {
    status: 206,
    headers: {
      'Accept-Ranges': 'bytes',
      'Content-Type': 'video/mp4',
      'Content-Length': String(end - start + 1),
      'Content-Range': 'bytes ' + start + '-' + end + '/' + video.size,
    },
  });
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(files.map(urlFor));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('margin-') && key !== cacheName) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    if (request.mode === 'navigate') {
      try {
        const response = await fetch(request, { cache: 'no-cache' });
        if (response.ok) return response;
        return (await cache.match(urlFor('index.html'), { ignoreVary: true })) || response;
      } catch {
        return (await cache.match(urlFor('index.html'), { ignoreVary: true })) || Response.error();
      }
    }
    const cached = await cache.match(request, { ignoreVary: true });
    const range = request.headers.get('Range');
    if (cached && range && request.destination === 'video') return cachedVideoRange(request, cached, range);
    return cached || fetch(request);
  })());
});`);
    },
  }],
});
