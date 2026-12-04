import assert from 'node:assert/strict'
import test from 'node:test'
import { fail } from '../src/shared/errors/app-error'
import { withIdempotency, type IdempotencyStore } from '../src/shared/utils/idempotency'

class MemoryStore<T> implements IdempotencyStore<T> {
  private readonly results = new Map<string, T>()
  private readonly reservations = new Set<string>()

  private key(key: string, scope: string): string {
    return `${scope}::${key}`
  }

  async get(key: string, scope: string): Promise<T | null> {
    return this.results.get(this.key(key, scope)) ?? null
  }

  async reserve(key: string, scope: string): Promise<boolean> {
    const identifier = this.key(key, scope)
    if (this.results.has(identifier) || this.reservations.has(identifier)) {
      return false
    }
    this.reservations.add(identifier)
    return true
  }

  async complete(key: string, scope: string, result: T): Promise<void> {
    const identifier = this.key(key, scope)
    this.results.set(identifier, result)
    this.reservations.delete(identifier)
  }

  async release(key: string, scope: string): Promise<void> {
    this.reservations.delete(this.key(key, scope))
  }

  isReserved(key: string, scope: string): boolean {
    return this.reservations.has(this.key(key, scope))
  }
}

test('une même clé retourne le même résultat sans rejouer le travail', async () => {
  const store = new MemoryStore<{ id: string }>()
  let calls = 0
  const work = async () => {
    calls += 1
    return { id: 'order-1' }
  }
  const first = await withIdempotency('cle-2026', 'orders:create', work, store)
  const second = await withIdempotency('cle-2026', 'orders:create', work, store)
  assert.deepEqual(first, { id: 'order-1' })
  assert.deepEqual(second, first)
  assert.equal(calls, 1)
})

test('la même clé dans un autre périmètre est indépendante', async () => {
  const store = new MemoryStore<string>()
  const first = await withIdempotency('cle-2026', 'orders:tenant-a', async () => 'a', store)
  const second = await withIdempotency('cle-2026', 'orders:tenant-b', async () => 'b', store)
  assert.equal(first, 'a')
  assert.equal(second, 'b')
})

test('un travail échoué libère la réservation', async () => {
  const store = new MemoryStore<string>()
  await assert.rejects(
    withIdempotency('cle-2026', 'orders:create', async () => {
      throw fail.validation('Échec simulé')
    }, store)
  )
  assert.equal(store.isReserved('cle-2026', 'orders:create'), false)
})

test('une réservation concurrente sans résultat est un conflit', async () => {
  const store = new MemoryStore<string>()
  await store.reserve('cle-2026', 'orders:create')
  await assert.rejects(
    withIdempotency('cle-2026', 'orders:create', async () => 'jamais exécuté', store),
    (error: unknown) => (error as { code?: string }).code === 'IDEMPOTENCY_CONFLICT'
  )
})
