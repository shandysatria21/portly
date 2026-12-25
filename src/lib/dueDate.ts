import type { PayMethod } from '../types.ts'

export const todayIso = () => new Date().toLocaleDateString('sv-SE')

export function resolveDue(
  method: PayMethod,
  days: number,
  dueOn: string | null,
  departedOn: string | null,
  acceptedOn: string | null,
): string | null {
  if (dueOn) return dueOn
  const start = method === 'oa' ? departedOn : method === 'da' ? acceptedOn : null
  if (!start || !Number.isInteger(days) || days < 0) return null

  const date = new Date(start + 'T00:00:00Z')
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== start) return null
  date.setUTCDate(date.getUTCDate() + days)
  return Number.isFinite(date.getTime()) ? date.toISOString().slice(0, 10) : null
}
