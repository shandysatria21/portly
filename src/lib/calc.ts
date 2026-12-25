export type Incoterm = 'FOB' | 'CNF' | 'CIF'

export interface PriceInput {
  qty: number
  unit: number // Rp per kg dari supplier
  trucking: number // Rp
  packing: number // Rp
  handling: number // Rp
  docs: number // Rp
  margin: number // %
  duty: number // % bea keluar
  fx: number // Rp per USD
  freight: number // USD per kontainer
  containers: number
  incoterm: Incoterm
}

export interface PriceResult {
  base: number // Rp
  costs: number // Rp
  margin: number // Rp
  duty: number // Rp
  fob: number // USD
  freight: number // USD
  cnf: number // USD
  insurance: number // USD
  cif: number // USD
  total: number // USD, sesuai incoterm terpilih
  perUnit: number // USD per kg
}

export const FX_ERROR = 'Isi kurs rupiah per USD dengan angka lebih besar dari nol.'

export function calcPrice(i: PriceInput): PriceResult | null {
  if (!Number.isFinite(i.fx) || i.fx <= 0) return null
  const base = i.qty * i.unit
  const costs = i.trucking + i.packing + i.handling + i.docs
  const subtotal = base + costs
  const margin = (subtotal * i.margin) / 100
  const duty = ((subtotal + margin) * i.duty) / 100
  const fob = (subtotal + margin + duty) / i.fx
  const freight = i.freight * i.containers
  const cnf = fob + freight
  const insurance = cnf * 1.1 * 0.003
  const cif = cnf + insurance
  const total = i.incoterm === 'FOB' ? fob : i.incoterm === 'CNF' ? cnf : cif
  if (!Number.isFinite(total)) return null
  return {
    base, costs, margin, duty, fob, freight, cnf, insurance, cif, total,
    perUnit: i.qty ? total / i.qty : 0,
  }
}
