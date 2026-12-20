export interface RateLimitDecision {
  allowed: boolean
  retryAfterMs: number
}

/**
 * Fenêtre glissante en mémoire, par clé (tenant + IP par exemple).
 * Suffisante pour une instance ; un déploiement multi-instance devra
 * partager le compteur (Redis ou équivalent).
 */
export function createRateLimiter(limit: number, windowMs: number) {
  if (!Number.isSafeInteger(limit) || limit < 1 || !Number.isSafeInteger(windowMs) || windowMs < 1) {
    throw new Error('Limite de débit invalide')
  }
  const hits = new Map<string, number[]>()

  return {
    take(key: string, now = Date.now()): RateLimitDecision {
      const windowStart = now - windowMs
      const recent = (hits.get(key) ?? []).filter((at) => at > windowStart)
      if (recent.length >= limit) {
        hits.set(key, recent)
        return { allowed: false, retryAfterMs: Math.max(0, recent[0] + windowMs - now) }
      }
      recent.push(now)
      hits.set(key, recent)
      if (hits.size > 10_000) {
        for (const [entryKey, entryHits] of hits) {
          if (entryHits.every((at) => at <= windowStart)) hits.delete(entryKey)
        }
      }
      return { allowed: true, retryAfterMs: 0 }
    }
  }
}
