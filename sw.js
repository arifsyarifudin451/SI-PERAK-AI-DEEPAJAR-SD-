/* Service worker SI-PERAK AI — aset statis cache-dulu + segarkan di latar; navigasi jaringan-dulu.
   Permintaan ke Google Apps Script TIDAK PERNAH di-cache. Naikkan VERSI setiap rilis. */
const VERSI = 'siperak-1.0.0';
const INTI = ['./', './index.html', './css/style.css?v=1.0.0', './js/config.js?v=1.0.0', './js/ikon.js?v=1.0.0', './js/skema.js?v=1.0.0', './js/inti.js?v=1.0.0',
  './js/render.js?v=1.0.0', './js/cetak.js?v=1.0.0', './js/halaman.js?v=1.0.0', './js/mulai.js?v=1.0.0', './manifest.json', './icons/icon-192.png', './icons/icon-512.png',
  './fonts/inter-latin-400-normal.woff2', './fonts/inter-latin-500-normal.woff2', './fonts/inter-latin-600-normal.woff2', './fonts/inter-latin-700-normal.woff2',
  './fonts/bricolage-grotesque-latin-600-normal.woff2', './fonts/bricolage-grotesque-latin-700-normal.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSI).then(c => c.addAll(INTI)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== VERSI).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || /script\.google(usercontent)?\.com$/.test(u.hostname) || u.hostname.endsWith('googleusercontent.com') || u.hostname === 'drive.google.com') return;
  if (u.origin !== location.origin) return;
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(VERSI).then(x => x.put('./index.html', c)); return r; }).catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(e.request).then(hit => {
    const jaringan = fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(VERSI).then(x => x.put(e.request, c)); } return r; }).catch(() => hit);
    return hit || jaringan;
  }));
});
