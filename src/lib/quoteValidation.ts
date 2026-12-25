import { calcPrice, FX_ERROR } from './calc.ts'
import type { Deal } from '../types.ts'

export function quoteError(deal: Deal): string | null {
  if (!Number.isFinite(deal.fx) || deal.fx <= 0) return FX_ERROR
  if (!deal.buyer.trim() || !deal.product.trim() || !deal.port.trim()) {
    return 'Lengkapi buyer, produk, dan pelabuhan di kalkulator.'
  }
  if (![deal.qty, deal.unit].every((value) => Number.isFinite(value) && value > 0)) {
    return 'Jumlah dan harga supplier harus lebih besar dari nol.'
  }
  const costs = [deal.trucking, deal.packing, deal.handling, deal.docs, deal.margin, deal.duty]
  if (!costs.every((value) => Number.isFinite(value) && value >= 0)) {
    return 'Biaya, margin, dan bea keluar harus berupa angka nol atau lebih.'
  }
  if (deal.incoterm !== 'FOB' && (!Number.isFinite(deal.freight) || deal.freight < 0 ||
      !Number.isInteger(deal.containers) || deal.containers <= 0)) {
    return 'Isi freight dengan angka nol atau lebih dan jumlah kontainer dengan bilangan bulat positif.'
  }
  const price = calcPrice(deal)
  return price && price.total >= 0.005 ? null : 'Total penawaran harus minimal USD 0,01.'
}
