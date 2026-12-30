// Instalação no celular e uso sem internet. Aberto com dois cliques (file://),
// não faz nada, porque o navegador não permite.
if (/^https?:$/.test(location.protocol)) {
  const manifesto = document.createElement('link')
  manifesto.rel = 'manifest'
  manifesto.href = './manifest.webmanifest'
  document.head.append(manifesto)

  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
      .catch(() => { /* sem service worker o app continua funcionando online */ })
  }
}
