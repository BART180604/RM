import { fail } from '../errors/app-error'

export interface IdempotencyStore<T> {
  get(key: string, scope: string): Promise<T | null>
  reserve(key: string, scope: string): Promise<boolean>
  complete(key: string, scope: string, result: T): Promise<void>
  release(key: string, scope: string): Promise<void>
}

export async function withIdempotency<T>(
  key: string,
  scope: string,
  work: () => Promise<T>,
  store: IdempotencyStore<T>
): Promise<T> {
  const existing = await store.get(key, scope)
  if (existing !== null) {
    return existing
  }
  if (!(await store.reserve(key, scope))) {
    const concurrent = await store.get(key, scope)
    if (concurrent !== null) {
      return concurrent
    }
    throw fail.idempotencyConflict()
  }
  try {
    const result = await work()
    await store.complete(key, scope, result)
    return result
  } catch (error) {
    await store.release(key, scope)
    throw error
  }
}
