// Only the standalone practice preview registers this worker. No requests, notes or responses from the portal.
const prefix = 'atoz-preview-'
const release = prefix + '1.0'
const shell = ['/', '/style.css','/flow.css','/site.js','/profile.js','/intake.js','/site.webmanifest',
  ...['logo.svg','reverse.svg','sprig.svg','favicon.svg','apple-touch-icon.png','maskable-512.png','favicon-192.png','favicon-512.png',
    'playfair.ttf','playfair-italic.ttf','source.woff2','anne-kitchen.webp','anne-strength.webp','anne-studio.webp','anne-melon.webp','anne-coffee.webp'].map(n=>'/assets/'+n)]
self.addEventListener('install', e => e.waitUntil(caches.open(release).then(cache => cache.addAll(shell))))
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys =>
  Promise.all(keys.filter(k => k.startsWith(prefix) && k !== release).map(k => caches.delete(k))))))
self.addEventListener('fetch', event => {
  const req = event.request
  const url = new URL(req.url)
  if (req.method !== 'GET' || url.origin !== self.location.origin || !shell.includes(url.pathname)) return
  event.respondWith(fetch(req).catch(() => caches.open(release).then(cache => cache.match(url.pathname))))
})
