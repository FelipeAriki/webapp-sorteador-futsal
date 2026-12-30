import test from 'node:test'
import assert from 'node:assert/strict'
import { sortear, forca, embaralhar, PEDRAS } from './sorteio.js'

const lista = pedras => embaralhar(pedras).map((pedra, i) => ({ id: i, pedra, goleiro: i < 6 }))
const aleatoria = () => lista(Array.from({ length: 30 }, () => PEDRAS[Math.floor(Math.random() * 4)]))
const espalhada = times => PEDRAS.every(p => {
  const c = times.map(t => t.filter(j => j.pedra === p).length)
  return Math.max(...c) - Math.min(...c) <= 1
})

test('todo sorteio tem 6 times de 5, 1 goleiro em cada e ninguém repetido', () => {
  const dif = {}; let mal = 0
  for (let n = 0; n < 300; n++) {
    const times = sortear(aleatoria())
    assert.equal(times.length, 6)
    for (const t of times) {
      assert.equal(t.length, 5)
      assert.equal(t.filter(j => j.goleiro).length, 1)
    }
    assert.equal(new Set(times.flat().map(j => j.id)).size, 30)
    if (!espalhada(times)) mal++
    const f = times.map(forca), d = Math.max(...f) - Math.min(...f)
    dif[d] = (dif[d] || 0) + 1
  }
  console.log('diferença de força:', dif, '| pedras mal espalhadas:', mal)
  assert.equal(mal, 0)
})

test('sortear de novo muda os times', () => {
  const l = aleatoria()
  const chave = () => sortear(l).map(t => t.map(j => j.id).sort().join()).sort().join('|')
  assert.equal(new Set(Array.from({ length: 20 }, chave)).size, 20)
})

test('recusa lista sem 6 goleiros', () => {
  const l = aleatoria(); l[0].goleiro = false
  assert.throws(() => sortear(l))
})
