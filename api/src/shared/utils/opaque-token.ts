import { createHash, createHmac, randomBytes } from 'node:crypto'

/**
 * Jeton opaque à usage unique (invitation, activation) : seul son empreinte
 * est stockée, le jeton en clair ne vit que dans le lien envoyé.
 */
export function hashOpaqueToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

export function createOpaqueToken(): { token: string; hash: string } {
  const token = randomBytes(32).toString('base64url')
  return { token, hash: hashOpaqueToken(token) }
}

/**
 * Jeton de suivi déterministe : un renvoi avec la même clé d'idempotence
 * retrouve le même lien sans stocker le jeton en clair.
 */
export function deriveTrackingToken(
  secret: string,
  tenantId: string,
  idempotencyKey: string
): string {
  return createHmac('sha256', secret).update(`${tenantId}:${idempotencyKey}`).digest('base64url')
}
