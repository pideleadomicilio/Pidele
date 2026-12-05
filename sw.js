/* Pídele · Service worker: guarda la app para abrir rápido y muestra las notificaciones con la app cerrada. */
const VERSION = 'pidele-v3.8.16';
const LIBS = 'pidele-libs-1'; // 2.86: librerías y letra en su propia caché: no se vuelven a bajar con cada versión
const COMPARTIDO = 'pidele-compartido'; // comprobante que llega desde "Compartir" de otra app
const BASE = ['./', './index.html', './manifest.json', './firebase-config.js', './icons/icon-192.png', './icons/icon-512.png'];

/* ---------- Notificaciones (Firebase Cloud Messaging) ---------- */
try {
  importScripts('./firebase-config.js');
  if (self.FIREBASE_CONFIG && FIREBASE_CONFIG.apiKey) {
    importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js',
      'https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');
    firebase.initializeApp(FIREBASE_CONFIG);
    firebase.messaging().onBackgroundMessage(p => mostrar(p.data || {}));
  }
} catch (e) { /* sin Firebase: la app sigue funcionando con actualizaciones al abrirla */ }

function mostrar(d) {
  return self.registration.showNotification(d.titulo || 'Pídele', {
    body: d.cuerpo || '', icon: './icons/icon-192.png', badge: './icons/icon-192.png',
    tag: d.tag || undefined, renotify: !!d.tag, vibrate: [200, 100, 200], data: { url: d.url || './' }
  });
}

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => {
    const abierta = l.find(c => c.url.startsWith(self.registration.scope));
    if (abierta) { abierta.postMessage({ abrir: url }); return abierta.focus(); }
    return clients.openWindow(url);
  }));
});

/* ---------- Caché de la app ---------- */
self.addEventListener('install', e => {
  // 2.68.6: al instalar una versión nueva, los archivos se piden a la red (cache:'reload'), no a la copia del navegador (que podía ser la anterior)
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(BASE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== COMPARTIDO && k !== LIBS).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

/*
 * - Archivos de la app: se responden AL INSTANTE desde la caché y se actualizan por detrás
 *   (antes se esperaba a la red, lo que hacía lenta la apertura con mala señal).
 * - Librerías con versión fija (mapas, Firebase) y la letra: caché primero, nunca cambian.
 * - Servidor, mapas (teselas), imágenes de Drive: siempre a la red.
 */
self.addEventListener('fetch', e => {
  // "Compartir" desde la app del banco (Android con Pídele instalada): se guarda el archivo y se abre la app
  if (e.request.method === 'POST' && new URL(e.request.url).pathname.endsWith('/compartir')) {
    e.respondWith((async () => {
      try {
        const f = await e.request.formData();
        const a = f.getAll('archivo').find(x => x && x.size) || null;
        if (a) {
          const c = await caches.open(COMPARTIDO);
          await c.put('./compartido-archivo', new Response(a, { headers: { 'Content-Type': a.type || 'application/octet-stream', 'X-Nombre': encodeURIComponent(a.name || 'comprobante') } }));
        }
      } catch (err) { /* sin archivo: la app avisa */ }
      return Response.redirect(new URL('./?compartido=1', self.registration.scope).href, 303);
    })());
    return;
  }
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  const propio = u.origin === self.location.origin;
  const libreria = u.hostname === 'cdnjs.cloudflare.com' || (u.hostname === 'www.gstatic.com' && u.pathname.startsWith('/firebasejs/')) || u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com'; // 2.86: la letra también se queda guardada
  if (libreria) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => {
      if (res.ok) { const copia = res.clone(); caches.open(LIBS).then(c => c.put(e.request, copia)); }
      return res;
    })));
    return;
  }
  if (!propio) return;
  if (u.pathname.endsWith('/sw.js')) return; // la versión publicada siempre se pregunta al sitio
  if (u.pathname.endsWith('/factura.html')) return; // 3.5.0: la página de factura siempre viene del sitio (sin copia)
  // la copia se renueva por detrás preguntando siempre al sitio (no-cache), para que la siguiente apertura ya traiga lo último
  let pet = e.request; try { pet = e.request.mode === 'navigate' ? new Request(e.request.url, { cache: 'no-cache' }) : new Request(e.request, { cache: 'no-cache' }); } catch (err) { pet = e.request; }
  const red = fetch(pet).then(res => {
    if (res.ok) { const copia = res.clone(); caches.open(VERSION).then(c => c.put(e.request, copia)); }
    return res;
  });
  // 3.7.46: Safari no abre una página si la respuesta viene de una redirección; se entrega "limpia"
  const limpia = r => r && r.redirected ? r.blob().then(b => new Response(b, { status: r.status, statusText: r.statusText, headers: r.headers })) : r;
  if (e.request.mode === 'navigate') {
    // 3.8.14: si ya hay copia guardada, se espera a la red máximo 2.5 s CONTANDO la descarga completa de la página
    // (antes bastaba con que el sitio empezara a contestar: con datos lentos se quedaba la pantalla negra mientras bajaba).
    // Sin copia (primera vez) se espera a la red. La versión nueva queda guardada para la siguiente apertura.
    const copia = () => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html')).then(limpia);
    const completa = red.then(r => r && r.ok ? r.blob().then(b => new Response(b, { status: r.status, statusText: r.statusText, headers: r.headers })) : limpia(r));
    e.respondWith(copia().then(c => {
      if (!c) return completa.catch(() => Response.error());
      return new Promise(ok => {
        let listo = false; const t = setTimeout(() => { if (!listo) { listo = true; ok(c); } }, 2500);
        completa.then(r => { if (!listo) { listo = true; clearTimeout(t); ok(r && r.ok ? r : c); } }).catch(() => { if (!listo) { listo = true; clearTimeout(t); ok(c); } });
      });
    }));
    e.waitUntil(red.catch(() => { }));
    return;
  }
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true })
      .then(r => r || red)
      .then(limpia)
      .catch(() => caches.match('./index.html'))
  );
  e.waitUntil(red.catch(() => { }));
});