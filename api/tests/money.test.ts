import assert from 'node:assert/strict'
import test from 'node:test'
import { allocateMinorUnits, sumMinorUnits, toMinorUnits } from '../src/shared/utils/money'

test('XOF utilise des unités entières', () => {
  assert.equal(toMinorUnits(1500, 'XOF'), 1500)
})

test('les devises à centimes sont converties sans flottant résiduel', () => {
  assert.equal(toMinorUnits(15.5, 'EUR'), 1550)
  assert.equal(toMinorUnits(0.1, 'USD') + toMinorUnits(0.2, 'USD'), 30)
})

test('la répartition conserve exactement le total', () => {
  const parts = allocateMinorUnits(100, [1, 1, 1])
  assert.deepEqual(parts, [34, 33, 33])
  assert.equal(sumMinorUnits(parts), 100)
})

test('une répartition avec poids nuls est refusée', () => {
  assert.throws(() => allocateMinorUnits(100, [0, 0]), RangeError)
})
