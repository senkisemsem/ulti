// Offline működés: az első megnyitáskor minden fájl a telefonra kerül, utána onnan indul a játék.
// A FILES listát és a VERSION értékét a tools/build.js tölti ki.
const VERSION = 'c37f167b9176', FILES = ['./', 'index.html', 'manifest.webmanifest', 'lapok/0.webp', 'lapok/1.webp', 'lapok/10.webp', 'lapok/11.webp', 'lapok/12.webp', 'lapok/13.webp', 'lapok/14.webp', 'lapok/15.webp', 'lapok/16.webp', 'lapok/17.webp', 'lapok/18.webp', 'lapok/19.webp', 'lapok/2.webp', 'lapok/20.webp', 'lapok/21.webp', 'lapok/22.webp', 'lapok/23.webp', 'lapok/24.webp', 'lapok/25.webp', 'lapok/26.webp', 'lapok/27.webp', 'lapok/28.webp', 'lapok/29.webp', 'lapok/3.webp', 'lapok/30.webp', 'lapok/31.webp', 'lapok/4.webp', 'lapok/5.webp', 'lapok/6.webp', 'lapok/7.webp', 'lapok/8.webp', 'lapok/9.webp', 'lapok/p1.webp', 'lapok/p2.webp', 'lapok/s0.webp', 'lapok/s1.webp', 'lapok/s2.webp', 'lapok/s3.webp', 'betuk/AlegreyaSans-500-latin-ext.woff2', 'betuk/AlegreyaSans-500-latin.woff2', 'betuk/AlegreyaSans-700-latin-ext.woff2', 'betuk/AlegreyaSans-700-latin.woff2', 'betuk/AlegreyaSans-800-latin-ext.woff2', 'betuk/AlegreyaSans-800-latin.woff2', 'betuk/Vollkorn-700-800-latin-ext.woff2', 'betuk/Vollkorn-700-800-latin.woff2', 'ikonok/192.png', 'ikonok/512.png', 'ikonok/maszk-512.png'], CACHE = 'ulti-' + VERSION;
self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('ulti-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c =>
    await c.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' && await c.match('./')) || fetch(e.request)));
});
