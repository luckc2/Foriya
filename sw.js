// ══════════════════════════════════════════════════
//  sw.js — Service Worker con cache controlado
//  SOLUCIÓN CACHE: Cambia CACHE_VERSION al desplegar
//  o usa Ctrl+Shift+R para forzar recarga hard.
// ══════════════════════════════════════════════════

const CACHE_VERSION = 'v2';
const CACHE_NAME    = `foriya-app-${CACHE_VERSION}`;

/** URL normalizada como clave de caché (string evita fallos de match por mode/credentials del navegador). */
function normalizeStorageUrl(urlString) {
  const u = new URL(urlString);
  u.hash = '';
  return u.toString();
}

function sliceBlobAsRange(blob, rangeHeader, contentType) {
  const size = blob.size;
  const type = contentType || 'application/octet-stream';
  const m = /^bytes=(\d*)-(\d*)$/i.exec((rangeHeader || '').trim());
  if (!m) {
    return new Response(blob, {
      headers: {
        'Content-Type': type,
        'Accept-Ranges': 'bytes',
        'Content-Length': String(size)
      }
    });
  }
  let start = m[1] === '' ? 0 : parseInt(m[1], 10);
  let end = m[2] === '' ? size - 1 : parseInt(m[2], 10);
  if (Number.isNaN(start)) start = 0;
  if (Number.isNaN(end)) end = size - 1;
  if (start >= size) {
    return new Response(null, {
      status: 416,
      statusText: 'Range Not Satisfiable',
      headers: { 'Content-Range': `bytes */${size}` }
    });
  }
  if (end >= size) end = size - 1;
  if (start > end) {
    return new Response(null, {
      status: 416,
      statusText: 'Range Not Satisfiable',
      headers: { 'Content-Range': `bytes */${size}` }
    });
  }
  const sliced = blob.slice(start, end + 1);
  return new Response(sliced, {
    status: 206,
    statusText: 'Partial Content',
    headers: {
      'Content-Type': type,
      'Content-Length': String(sliced.size),
      'Content-Range': `bytes ${start}-${end}/${size}`,
      'Accept-Ranges': 'bytes'
    }
  });
}

async function respondSupabaseStorage(request, cacheName) {
  const rangeHeader = request.headers.get('range');
  const urlStr = normalizeStorageUrl(request.url);
  const cache = await caches.open(cacheName);
  const cached = await cache.match(urlStr);

  if (cached) {
    const ct = cached.headers.get('Content-Type') || 'application/octet-stream';
    if (!rangeHeader) return cached;
    const blob = await cached.blob();
    return sliceBlobAsRange(blob, rangeHeader, ct);
  }

  try {
    const networkRes = await fetch(urlStr, { mode: 'cors', credentials: 'omit' });
    if (networkRes.ok && networkRes.status === 200) {
      await cache.put(urlStr, networkRes.clone());
    }
    if (rangeHeader && networkRes.ok && networkRes.status === 200) {
      const blob = await networkRes.blob();
      const ct = networkRes.headers.get('Content-Type') || 'application/octet-stream';
      return sliceBlobAsRange(blob, rangeHeader, ct);
    }
    return networkRes;
  } catch (err) {
    return new Response('', { status: 503 });
  }
}

const urlsToCache = [
  './',
  './index.html',
  './final.html',
  './carta.html',
  './album.html',
  './admin.html',
  './CSS/cssfinal.css',
  './CSS/style.css',
  './JS/admin.js',
  './JS/jsfinal.js',
  './JS/script.js',
  './JS/supabase.js',
  './JS/register-sw.js',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

// ── INSTALL: cachear y activar inmediatamente ──
self.addEventListener('install', e => {
  // skipWaiting hace que el nuevo SW tome control SIN esperar que se cierren pestañas
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE_NAME).then(cache =>
      Promise.allSettled(
        urlsToCache.map(url => cache.add(url).catch(err => console.warn('No se pudo cachear:', url)))
      )
    )
  );
});

// ── ACTIVATE: borrar caches viejos y tomar control ──
self.addEventListener('activate', e => {
  // clients.claim hace que el SW tome control de pestañas ya abiertas
  e.waitUntil(
    Promise.all([
      self.clients.claim(),
      caches.keys().then(keys =>
        Promise.all(
          keys
            .filter(k => k.startsWith('foriya-app-') && k !== CACHE_NAME)
            .map(k => {
              console.log('[SW] Borrando cache viejo:', k);
              return caches.delete(k);
            })
        )
      )
    ])
  );
});

// ── FETCH: estrategia por tipo de recurso ──
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;

  const url = new URL(e.request.url);

  // 1. OneSignal → siempre red, sin cache
  if (url.hostname.includes('onesignal.com')) {
    e.respondWith(fetch(e.request, { cache: 'no-store' }).catch(() => new Response('')));
    return;
  }

  // 1b. Supabase Storage (imágenes, música, videos) → Cache First con red como fallback
  //     Así funcionan offline si ya se cargaron antes
  if (url.hostname.includes('supabase.co') && url.pathname.includes('/storage/')) {
    e.respondWith(respondSupabaseStorage(e.request, CACHE_NAME));
    return;
  }

  // 1c. Supabase REST (base de datos) → Red primero, cache como fallback offline
  if (url.hostname.includes('supabase.co')) {
    e.respondWith(
      fetch(e.request, { cache: 'no-store' }).then(response => {
        if (!response || response.status !== 200) return response;
        const clone = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(e.request, clone));
        return response;
      }).catch(() => caches.match(e.request) || new Response('[]'))
    );
    return;
  }

  // 2. CDNs externos (fonts, scripts) → red primero, cache como fallback
  if (url.origin !== location.origin) {
    e.respondWith(
      fetch(e.request).catch(() => caches.match(e.request))
    );
    return;
  }

  // 3. JS y CSS propios → Network First (siempre intenta red, guarda en cache)
  //    Así al actualizar el código, el navegador carga la versión nueva.
  if (/\.(js|css)$/.test(url.pathname)) {
    e.respondWith(
      fetch(e.request, { cache: 'no-cache' })
        .then(response => {
          if (!response || response.status !== 200) return response;
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(e.request, clone));
          return response;
        })
        .catch(() => caches.match(e.request))
    );
    return;
  }

  // 4. HTML → Network First (para que cambios en el HTML sean inmediatos)
  if (/\.html$/.test(url.pathname) || url.pathname === '/' || url.pathname === '') {
    e.respondWith(
      fetch(e.request, { cache: 'no-cache' })
        .then(response => {
          if (!response || response.status !== 200) return response;
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(e.request, clone));
          return response;
        })
        .catch(() => caches.match(e.request) || caches.match('./index.html'))
    );
    return;
  }

  // 5. Audio, imágenes e iconos → Cache First (no cambian seguido)
  e.respondWith(
    caches.match(e.request).then(cached => {
      if (cached) return cached;
      return fetch(e.request).then(response => {
        if (!response || response.status !== 200) return response;
        const clone = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(e.request, clone));
        return response;
      }).catch(() => caches.match('./index.html'));
    })
  );
});
