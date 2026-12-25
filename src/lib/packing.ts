export const PACK_TYPES = ['Box', 'Karung', 'PP bag', 'Jumbo bag', 'Drum']
export const BULK = 'Curah'

// Dihitung dalam gram supaya desimal tidak meleset
export function packCountFor(netKg: number, unitKg: number) {
  const net = Math.round(netKg * 1000)
  const unit = Math.round(unitKg * 1000)
  if (!Number.isSafeInteger(net) || net <= 0 || !Number.isSafeInteger(unit) || unit <= 0) return null
  return { count: Math.ceil(net / unit), lastKg: (net % unit) / 1000 }
}