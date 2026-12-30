// Leitura do que está salvo no aparelho. Nada aqui pode lançar erro:
// dado corrompido é descartado para a tela nunca ficar em branco.
import { GOLEIROS, LINHA, PEDRAS, POR_TIME, TIMES, TOTAL } from './sorteio.js'

export const CHAVE = 'sorteador-times:v1'
export const NOME_MAXIMO = 30

export const limpar = nome => nome.trim().replace(/\s+/g, ' ')

const objeto = x => typeof x === 'object' && x !== null

// Mantém só os jogadores válidos, sem id repetido e sem passar das vagas.
function lerJogadores(lista) {
  if (!Array.isArray(lista)) return []
  const ids = new Set(), jogadores = []
  let goleiros = 0, linha = 0
  for (const j of lista) {
    if (!objeto(j) || typeof j.id !== 'string' || !j.id || ids.has(j.id)) continue
    if (typeof j.nome !== 'string' || !PEDRAS.includes(j.pedra) || typeof j.goleiro !== 'boolean') continue
    const nome = limpar(j.nome).slice(0, NOME_MAXIMO).trim()
    if (!nome || (j.goleiro ? goleiros >= GOLEIROS : linha >= LINHA)) continue
    if (j.goleiro) goleiros++; else linha++
    ids.add(j.id)
    jogadores.push({ id: j.id, nome, pedra: j.pedra, goleiro: j.goleiro })
  }
  return jogadores
}

// Times só valem se forem exatamente os jogadores da lista; senão, null.
function lerTimes(times, jogadores) {
  if (jogadores.length !== TOTAL || !Array.isArray(times) || times.length !== TIMES) return null
  const porId = new Map(jogadores.map(j => [j.id, j]))
  const lidos = []
  for (const time of times) {
    if (!Array.isArray(time) || time.length !== POR_TIME) return null
    const lido = []
    for (const s of time) {
      const j = objeto(s) ? porId.get(s.id) : undefined
      if (!j || s.pedra !== j.pedra || s.goleiro !== j.goleiro) return null
      porId.delete(j.id) // cada jogador só entra em um time
      lido.push(j)
    }
    if (lido.filter(j => j.goleiro).length !== 1) return null
    // o primeiro de cada time é desenhado no gol
    lidos.push(lido.sort((a, b) => b.goleiro - a.goleiro))
  }
  return lidos
}

export function carregar(armazenamento) {
  try {
    const d = JSON.parse((armazenamento ?? localStorage).getItem(CHAVE))
    const jogadores = lerJogadores(d?.jogadores)
    return { jogadores, times: lerTimes(d?.times, jogadores) }
  } catch {
    return { jogadores: [], times: null } // armazenamento bloqueado ou JSON inválido
  }
}
