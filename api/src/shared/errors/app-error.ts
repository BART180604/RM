export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'TENANT_CONTEXT_MISSING'
  | 'TENANT_MISMATCH'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'IDEMPOTENCY_CONFLICT'
  | 'PAYMENT_NOT_CONFIRMED'
  | 'STATE_TRANSITION_FORBIDDEN'
  | 'RATE_LIMITED'
  | 'INTERNAL_ERROR'

export class AppError extends Error {
  readonly code: ErrorCode
  readonly statusCode: number
  readonly details: unknown

  constructor(code: ErrorCode, message: string, statusCode: number, details?: unknown) {
    super(message)
    this.name = 'AppError'
    this.code = code
    this.statusCode = statusCode
    this.details = details
  }
}

export const fail = {
  validation: (message: string, details?: unknown) => new AppError('VALIDATION_ERROR', message, 400, details),
  unauthorized: () => new AppError('UNAUTHORIZED', 'Authentification requise', 401),
  forbidden: (message = 'Action non autorisée') => new AppError('FORBIDDEN', message, 403),
  tenantMissing: () => new AppError('TENANT_CONTEXT_MISSING', 'Contexte tenant absent', 403),
  tenantMismatch: () => new AppError('TENANT_MISMATCH', 'Ressource hors tenant', 404),
  notFound: (message = 'Ressource introuvable') => new AppError('NOT_FOUND', message, 404),
  conflict: (message: string, details?: unknown) => new AppError('CONFLICT', message, 409, details),
  idempotencyConflict: () => new AppError('IDEMPOTENCY_CONFLICT', 'Cette opération a déjà été traitée', 409),
  paymentNotConfirmed: () => new AppError('PAYMENT_NOT_CONFIRMED', 'Paiement non confirmé par le prestataire', 409),
  transition: (message: string) => new AppError('STATE_TRANSITION_FORBIDDEN', message, 409),
  rateLimited: (message = 'Trop de demandes, réessayez dans un instant') =>
    new AppError('RATE_LIMITED', message, 429),
  internal: (message = 'Erreur interne') => new AppError('INTERNAL_ERROR', message, 500)
}
