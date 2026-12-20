import assert from 'node:assert/strict'
import test from 'node:test'
import { createRateLimiter } from '../src/shared/utils/rate-limiter'

test('la fenêtre glissante autorise puis refuse au-delà de la limite', () => {
  const limiter = createRateLimiter(2, 1_000)
  const base = 10_000
  assert.equal(limiter.take('tenant:ip', base).allowed, true)
  assert.equal(limiter.take('tenant:ip', base + 200).allowed, true)
  const refused = limiter.take('tenant:ip', base + 400)
  assert.equal(refused.allowed, false)
  assert.equal(refused.retryAfterMs, 600)
})

test('la clé isole les tenants et la fenêtre expire', () => {
  const limiter = createRateLimiter(1, 1_000)
  assert.equal(limiter.take('a', 0).allowed, true)
  assert.equal(limiter.take('b', 0).allowed, true)
  assert.equal(limiter.take('a', 100).allowed, false)
  assert.equal(limiter.take('a', 1_001).allowed, true)
})
