/* Service worker da Sala: deixa o app instalável e abre a casca do site sem internet.
   A API nunca é guardada em cache (notas e provas sempre vêm do servidor). */
const CACHE = 'sala-v3'
const CASCA = ['/', '/manifest.webmanifest', '/favicon.svg', '/icons/icone-192.png']

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CASCA)).then(() => self.skipWaiting()))
})
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()))
})
self.addEventListener('fetch', (e) => {
  const req = e.request
  const url = new URL(req.url)
  if (req.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return
  if (req.mode === 'navigate') {
    // Página: tenta a rede; sem internet, usa a casca guardada
    e.respondWith(fetch(req).then((r) => { caches.open(CACHE).then((c) => c.put('/', r.clone())); return r }).catch(() => caches.match('/')))
    return
  }
  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/fonts/') || url.pathname.startsWith('/icons/')) {
    // Arquivos com hash no nome: cache primeiro
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => { const copia = r.clone(); caches.open(CACHE).then((c) => c.put(req, copia)); return r })))
  }
})

/* Clique numa notificação: abre (ou foca) a Sala na atividade. */
self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const url = (e.notification.data && e.notification.data.url) || '/turmas'
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((abas) => {
    const aba = abas.find((c) => new URL(c.url).origin === self.location.origin)
    if (aba) return aba.focus().then(() => aba.navigate(url))
    return self.clients.openWindow(url)
  }))
})

/* Push do servidor: chega mesmo com a Sala fechada. */
self.addEventListener('push', (e) => {
  let d = {}
  try { d = e.data ? e.data.json() : {} } catch { d = { titulo: e.data && e.data.text() } }
  e.waitUntil(self.registration.showNotification(d.titulo || 'Sala', {
    body: d.texto || '', icon: '/icons/icone-192.png', badge: '/icons/icone-192.png', data: { url: d.url || '/turmas' },
  }))
})
