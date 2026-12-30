export const TIMES = 6
export const POR_TIME = 5
export const GOLEIROS = TIMES
export const LINHA = TIMES * (POR_TIME - 1)
export const TOTAL = GOLEIROS + LINHA
export const PEDRAS = ['A', 'B', 'C', 'D']
export const PONTOS = { A: 4, B: 3, C: 2, D: 1 }

export const forca = time => time.reduce((s, j) => s + PONTOS[j.pedra], 0)

function sorte(n) {
  const limite = Math.floor(2 ** 32 / n) * n
  const b = new Uint32Array(1)
  do crypto.getRandomValues(b); while (b[0] >= limite)
  return b[0] % n
}

export function embaralhar(lista) {
  const a = [...lista]
  for (let i = a.length - 1; i > 0; i--) {
    const j = sorte(i + 1)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// Quanto menor, mais justo: primeiro cada pedra bem espalhada, depois forças próximas.
export function custo(times) {
  let desvio = 0
  for (const p of PEDRAS) {
    const c = times.map(t => t.filter(j => j.pedra === p).length)
    const total = c.reduce((a, b) => a + b, 0)
    const min = Math.floor(total / times.length), max = Math.ceil(total / times.length)
    for (const n of c) desvio += Math.max(0, min - n, n - max)
  }
  const f = times.map(forca)
  const media = f.reduce((a, b) => a + b, 0) / f.length
  const variacao = f.reduce((s, x) => s + (x - media) ** 2, 0)
  return desvio * 1e6 + (Math.max(...f) - Math.min(...f)) * 1e3 + variacao
}

// Sorteia tudo ao acaso e troca jogadores da mesma função (goleiro com goleiro,
// linha com linha) enquanto a troca deixar os times mais equilibrados.
export function sortear(jogadores, tentativas = 30) {
  const goleiros = jogadores.filter(j => j.goleiro)
  const linha = jogadores.filter(j => !j.goleiro)
  if (goleiros.length !== GOLEIROS || linha.length !== LINHA) throw new Error('Lista incompleta')

  let melhor, menor = Infinity
  for (let n = 0; n < tentativas; n++) {
    const g = embaralhar(goleiros), l = embaralhar(linha)
    const times = g.map((goleiro, i) => [goleiro, ...l.slice(i * 4, i * 4 + 4)])
    let atual = custo(times), mudou = true
    while (mudou) {
      mudou = false
      for (let a = 0; a < TIMES; a++) for (let b = a + 1; b < TIMES; b++)
        for (let i = 0; i < POR_TIME; i++) for (let k = i ? 1 : 0; k < (i ? POR_TIME : 1); k++) {
          if (times[a][i].pedra === times[b][k].pedra) continue
          const trocar = () => { [times[a][i], times[b][k]] = [times[b][k], times[a][i]] }
          trocar()
          const novo = custo(times)
          if (novo < atual - 1e-9) { atual = novo; mudou = true } else trocar()
        }
    }
    if (atual < menor - 1e-9) { menor = atual; melhor = times }
  }
  return embaralhar(melhor).map(([goleiro, ...resto]) =>
    [goleiro, ...resto.sort((x, y) => PONTOS[y.pedra] - PONTOS[x.pedra])])
}
