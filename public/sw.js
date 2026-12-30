// Rede primeiro, cache de reserva: com internet vem sempre a versão nova;
// sem internet (ou com sinal muito fraco) abre a última que foi baixada.
const VERSAO = 'v2'
const PREFIXO = `sorteador-times|${self.registration.scope}|`
const CACHE = PREFIXO + VERSAO
const ESPERA = 4000

const PAGINA = self.registration.scope
const ARQUIVOS = ['./', './manifest.webmanifest', './icone-192.png', './icone-512.png',
  './icone-maskable-512.png', './apple-touch-icon.png']

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(ARQUIVOS.map(a => new Request(a, { cache: 'reload' }))))
    .then(() => self.skipWaiting()))
})

// Apaga só as versões antigas deste app; outros caches do mesmo site ficam.
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(nomes => Promise.all(nomes.filter(n => n.startsWith(PREFIXO) && n !== CACHE).map(n => caches.delete(n))))
    .then(() => self.clients.claim()))
})

self.addEventListener('fetch', e => {
  const { request } = e
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  const endereco = url.origin + url.pathname
  const navegacao = request.mode === 'navigate'
  const pagina = navegacao && (endereco === PAGINA || endereco === PAGINA + 'index.html')
  if (!pagina && (navegacao || !ARQUIVOS.some(a => new URL(a, PAGINA).href === endereco))) return
  responder(e, pagina ? PAGINA : endereco)
})

function responder(e, chave) {
  const cache = caches.open(CACHE)
  const rede = fetch(e.request, { cache: 'no-cache' }).then(async resposta => {
    if (resposta.ok) await (await cache).put(chave, resposta.clone()).catch(() => {})
    return resposta
  })
  e.waitUntil(rede.catch(() => {}))
  e.respondWith(cache.then(c => c.match(chave, { ignoreVary: true })).then(guardada => {
    if (!guardada) return rede
    const demora = new Promise(ok => setTimeout(ok, ESPERA, guardada))
    return Promise.race([rede.then(r => r.ok ? r : guardada, () => guardada), demora])
  }))
}
