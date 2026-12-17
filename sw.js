// Service worker: makes Super F1 installable and playable offline.
// Strategy: answer from the cache at once, refresh the cache in the background
// (stale-while-revalidate), so a new version is picked up at the next launch.
// The LAN server (/ws) is never cached.
const CACHE = 'superf1-172278c716';
const SHELL = ['./', './index.html', './css/style.css', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png',
  './src/util.js', './src/i18n.js', './src/lang/it.js', './src/lang/pt.js', './src/lang/en.js', './src/gl2d.js', './src/voxels.js', './src/models.js', './src/teams.js', './src/flags.js', './src/circuits.js', './src/tracks.js', './src/save.js',
  './src/audio.js', './src/haptics.js', './src/music.js', './src/engine.js', './src/input.js', './src/physics.js', './src/sim.js', './src/weather.js', './src/sky.js', './src/trackside.js', './src/damage.js', './src/drs.js', './src/ambient.js', './src/game.js', './src/quali.js', './src/render.js', './src/hud.js',
  './src/celebrate.js', './src/radio.js', './src/net.js', './src/ui.js', './src/pwa.js', './src/main.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.pathname.endsWith('/ws') || url.pathname.startsWith('/api/')) return;
  const fonts = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (url.origin !== location.origin && !fonts) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(req, { ignoreSearch: true });
    const net = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
