/** Small helpers shared by the route handlers. */

/**
 * Parses a chair id coming from the URL.
 * Returns `null` for anything that is not a positive integer so callers can
 * answer with a 400 instead of letting Prisma throw.
 */
export function parseChairId(value: string | number): number | null {
  const id = typeof value === 'number' ? value : Number.parseInt(value, 10)
  if (!Number.isInteger(id) || id <= 0) return null
  return id
}

/** Type guard for Prisma "unique constraint failed" errors (P2002). */
export function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === 'P2002'
  )
}
