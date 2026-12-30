import test from 'node:test'
import assert from 'node:assert/strict'
import { sortear, custo, embaralhar, PEDRAS } from './sorteio.js'

const aleatoria = () => embaralhar(Array.from({ length: 30 }, (_, i) => ({ id: i, goleiro: i < 6, pedra: PEDRAS[Math.floor(Math.random() * 4)] })))

test('o resultado não melhora com 10 vezes mais tentativas', () => {
  let piores = 0
  for (let n = 0; n < 40; n++) {
    const l = aleatoria()
    if (custo(sortear(l)) > custo(sortear(l, 300)) + 1e-6) piores++
  }
  assert.equal(piores, 0)
})
