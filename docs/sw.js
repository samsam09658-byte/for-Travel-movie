/* FUKUNYAN 후쿠냥 — Service Worker (PWA)
 *
 *  · HTML navigations : Network-First  (opening offline falls back to the cached page)
 *  · Same-origin static assets : Stale-While-Revalidate
 *  · Cross-origin requests (Supabase auth/db, GA4, Open-Meteo, open.er-api,
 *    jsDelivr, OpenStreetMap tiles …) are NEVER intercepted.
 *  · Only paths under this site's scope (/for-Travel-movie/) are handled, because
 *    several GitHub Pages sites share the samsam09658-byte.github.io origin.
 *
 *  When you deploy changed HTML/CSS/JS, bump CACHE_VERSION so returning
 *  visitors receive the new file set on their next launch.
 */
const CACHE_PREFIX = 'for-travel-movie-';
const CACHE_VERSION = 'v20261225a';
const CACHE_NAME = CACHE_PREFIX + CACHE_VERSION;

/* Relative to the worker scope → https://…/for-Travel-movie/<path> */
const PRECACHE = [
  'index.html',
  'ja/index.html',
  'en/index.html',
  'blog/index.html',
  'blog/fukuoka-hotel-2027.html',
  'blog/assets/blog.css',
  'manifest.json',
  'ja/manifest.json',
  'en/manifest.json',
  'assets/style.css',
  'assets/app.js',
  'assets/bus.js',
  'assets/saved.js',
  'assets/community.js',
  'assets/explore.js',
  'assets/share.js',
  'assets/pwa.js',
  'assets/fukunyan-icon.png',
  'assets/fukunyan.webp',
  'assets/favicon.png',
  'assets/icon-192.png',
  'assets/icon-512.png',
  'assets/apple-touch-icon.png',
  'assets/vendor/leaflet.js',
  'assets/vendor/leaflet.css',
  'assets/vendor/images/marker-icon.png',
  'assets/vendor/images/marker-icon-2x.png',
  'assets/vendor/images/marker-shadow.png',
  'assets/vendor/images/layers.png',
  'assets/vendor/images/layers-2x.png'
];

const SCOPE_URL = new URL(self.registration.scope);
const SCOPE_PATH = SCOPE_URL.pathname;                         // '/for-Travel-movie/'
const SCOPE_BARE = SCOPE_PATH.replace(/\/$/, '');              // '/for-Travel-movie'
const SW_PATH = new URL(self.location.href).pathname;          // '/for-Travel-movie/sw.js'

/* Normalise a URL to a query-less cache key; folders map to index.html */
function cacheKey(input) {
  const u = new URL(typeof input === 'string' ? input : input.url, self.location.origin);
  let p = u.pathname;
  if (p.endsWith('/')) p += 'index.html';
  else if (!/\.[a-z0-9]+$/i.test(p)) p += '/index.html';
  return u.origin + p;
}

function keepAlive(event, promise) {
  try {
    if (event && typeof event.waitUntil === 'function') event.waitUntil(promise);
  } catch (e) { /* event already settled — the promise still runs */ }
}

async function precache() {
  const cache = await caches.open(CACHE_NAME);
  await Promise.all(PRECACHE.map(async (path) => {
    const url = new URL(path, self.registration.scope).href;
    try {
      const res = await fetch(new Request(url, { cache: 'reload' }));
      if (res && res.ok) await cache.put(cacheKey(url), res);
    } catch (e) { /* one missing file must never block the install */ }
  }));
}

self.addEventListener('install', (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter((k) => k.indexOf(CACHE_PREFIX) === 0 && k !== CACHE_NAME)
        .map((k) => caches.delete(k))
    );
    if (self.registration.navigationPreload) {
      try { await self.registration.navigationPreload.disable(); } catch (e) {}
    }
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  if (req.headers && req.headers.has('range')) return;

  let url;
  try { url = new URL(req.url); } catch (e) { return; }

  /* 1) Other origins: Supabase, GA4, weather/FX APIs, CDNs, map tiles → untouched */
  if (url.origin !== self.location.origin) return;

  /* 2) Same origin but outside this site's folder (other GitHub Pages sites) */
  if (url.pathname !== SCOPE_BARE && url.pathname.indexOf(SCOPE_PATH) !== 0) return;

  /* 3) Never intercept the service worker script itself */
  if (url.pathname === SW_PATH) return;

  if (req.mode === 'navigate' || req.destination === 'document') {
    event.respondWith(networkFirst(req, event));
  } else {
    event.respondWith(staleWhileRevalidate(req, event));
  }
});

async function networkFirst(req, event) {
  const cache = await caches.open(CACHE_NAME);
  const key = cacheKey(req.url);
  try {
    const res = await fetch(req);
    if (res && res.ok) {
      keepAlive(event, cache.put(key, res.clone()).catch(() => {}));
      return res;
    }
    const cached = await cache.match(key);
    return cached || res;
  } catch (err) {
    const cached = await cache.match(key);
    if (cached) return cached;
    /* last resort: the cached home page */
    const home = await cache.match(cacheKey(new URL('index.html', self.location.href).href));
    if (home) return home;
    return new Response(
      '<!doctype html><meta charset="utf-8"><title>Offline</title>' +
      '<p style="font-family:sans-serif;padding:24px;line-height:1.7">' +
      '오프라인 상태예요. 한 번 열었던 페이지는 신호가 없어도 볼 수 있어요.</p>',
      { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
    );
  }
}

async function staleWhileRevalidate(req, event) {
  const cache = await caches.open(CACHE_NAME);
  const key = cacheKey(req.url);
  const cached = await cache.match(key);

  const refresh = fetch(req).then((res) => {
    if (res && res.ok && res.type === 'basic') {
      keepAlive(event, cache.put(key, res.clone()).catch(() => {}));
    }
    return res;
  }).catch(() => null);

  if (cached) {
    keepAlive(event, refresh.then(() => {}).catch(() => {}));
    return cached;
  }
  const res = await refresh;
  if (res) return res;
  return new Response('', { status: 504, statusText: 'Offline' });
}
