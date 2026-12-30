import test from 'node:test'
import assert from 'node:assert/strict'
import { carregar, CHAVE } from './dados.js'
import { sortear, PEDRAS } from './sorteio.js'

const lista = () => Array.from({ length: 30 }, (_, i) => ({ id: `j${i}`, nome: `Jogador ${i}`, pedra: PEDRAS[i % 4], goleiro: i < 6 }))
const ler = texto => carregar({ getItem: chave => chave === CHAVE ? texto : null })
const salvo = d => ler(JSON.stringify(d))
const vazio = { jogadores: [], times: null }

// lista boa e times sorteados, com uma alteração nos times
const comTimes = mexer => {
  const jogadores = lista()
  const times = structuredClone(sortear(jogadores))
  mexer(times)
  return salvo({ jogadores, times })
}

test('lista e times válidos voltam iguais', () => {
  const jogadores = lista(), times = sortear(jogadores)
  assert.deepEqual(salvo({ jogadores, times }), { jogadores, times })
})

test('nada salvo, JSON quebrado ou formato errado começa vazio', () => {
  for (const texto of [null, '', '{', 'null', '42', '"oi"', '[]', '{}', '{"jogadores":"x"}', '{"jogadores":{"length":3}}'])
    assert.deepEqual(ler(texto), vazio, String(texto))
})

test('armazenamento que lança erro começa vazio', () => {
  assert.deepEqual(carregar({ getItem() { throw new Error('bloqueado') } }), vazio)
})

test('jogador inválido é descartado e os bons ficam', () => {
  const bom = { id: 'a', nome: 'Ana', pedra: 'B', goleiro: false }
  const ruins = [null, 5, 'x', [], {}, { ...bom, id: '' }, { ...bom, id: 7 }, { ...bom, id: 'b', nome: '   ' },
    { ...bom, id: 'c', nome: {} }, { ...bom, id: 'd', pedra: 'E' }, { ...bom, id: 'e', goleiro: 'sim' }, bom]
  assert.deepEqual(salvo({ jogadores: [bom, ...ruins] }), { jogadores: [bom], times: null })
})

test('nome é limpo e cortado em 30 letras', () => {
  const j = { id: 'a', nome: `  Zé   ${'a'.repeat(50)}`, pedra: 'A', goleiro: false }
  const [lido] = salvo({ jogadores: [j] }).jogadores
  assert.equal(lido.nome, `Zé ${'a'.repeat(27)}`)
})

test('não passa de 6 goleiros nem de 24 de linha', () => {
  const extra = lista().map(j => ({ ...j, id: `x${j.id}` }))
  const { jogadores } = salvo({ jogadores: [...lista(), ...extra] })
  assert.equal(jogadores.filter(j => j.goleiro).length, 6)
  assert.equal(jogadores.filter(j => !j.goleiro).length, 24)
})

test('times inválidos viram null e a lista fica', () => {
  const casos = {
    'não é lista': t => { t.length = 0 },
    '5 times': t => { t.pop() },
    'time com 4': t => { t[0].pop() },
    'time não é lista': t => { t[1] = 'x' },
    'jogador nulo': t => { t[2][1] = null },
    'id desconhecido': t => { t[0][1].id = 'fantasma' },
    'jogador repetido': t => { t[0][1] = t[1][1] },
    'pedra diferente da lista': t => { t[0][1].pedra = t[0][1].pedra === 'A' ? 'B' : 'A' },
    'dois goleiros no mesmo time': t => { [t[0][1], t[1][0]] = [t[1][0], t[0][1]] },
  }
  for (const [caso, mexer] of Object.entries(casos)) {
    const d = comTimes(mexer)
    assert.equal(d.times, null, caso)
    assert.equal(d.jogadores.length, 30, caso)
  }
})

test('goleiro fora da primeira posição volta para o gol', () => {
  const d = comTimes(t => t[0].reverse())
  assert.ok(d.times.every(t => t[0].goleiro))
})

test('jogador descartado da lista invalida os times', () => {
  const jogadores = lista(), times = sortear(jogadores)
  jogadores[10] = { ...jogadores[10], pedra: 'Z' }
  const d = salvo({ jogadores, times })
  assert.equal(d.times, null)
  assert.equal(d.jogadores.length, 29)
})
