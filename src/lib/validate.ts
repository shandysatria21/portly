import { BULK, packCountFor } from './packing'
import type { PackingDetails } from '../types'

export type CheckLevel = 'ok' | 'warn' | 'err'

export interface Check {
  level: CheckLevel
  text: string
}

const num = (n: number, d = 0) => n.toLocaleString('id-ID', { maximumFractionDigits: d })

const toNum = (s: string) => {
  if (s.trim() === '') return null
  const v = Number(s)
  return Number.isFinite(v) ? v : null
}

export function packingChecks(p: PackingDetails, invoiceQty: number): Check[] {
  const out: Check[] = []
  const count = toNum(p.packCount)
  const unit = toNum(p.unitKg)
  const netInput = toNum(p.netKg)
  const gross = toNum(p.grossKg)
  const net = netInput ?? invoiceQty

  // 1. Jumlah kemasan × berat per kemasan vs berat bersih
  const auto = unit === null ? null : packCountFor(net, unit)
  if (p.packType === BULK) {
    // Barang curah tidak punya hitungan kemasan
  } else if (auto && auto.lastKg > 0 && count === auto.count) {
    out.push({
      level: 'warn',
      text: `${num(count)} kemasan, kemasan terakhir berisi ${num(auto.lastKg, 3)} kg.`,
    })
  } else if (count !== null && unit !== null && count > 0 && unit > 0) {
    const calc = count * unit
    const diff = net - calc
    if (Math.abs(diff) < 0.0005) {
      out.push({
        level: 'ok',
        text: `${num(count)} kemasan × ${num(unit, 3)} kg = ${num(calc, 3)} kg, cocok dengan berat bersih.`,
      })
    } else {
      const pct = (Math.abs(diff) / calc) * 100
      out.push({
        level: 'err',
        text:
          `Hitungan kemasan ${num(calc, 3)} kg, berat bersih ${num(net, 3)} kg. ` +
          `Selisih ${num(Math.abs(diff), 3)} kg (${num(pct, 2)}%), berat bersih ` +
          `${diff > 0 ? 'lebih besar' : 'lebih kecil'} dari hitungan.`,
      })
    }
  } else {
    out.push({
      level: 'warn',
      text: 'Isi jumlah kemasan dan berat per kemasan untuk memvalidasi berat bersih.',
    })
  }

  // 2. Berat kotor harus ≥ berat bersih
  if (gross === null) {
    out.push({ level: 'warn', text: 'Berat kotor belum diisi.' })
  } else if (gross >= net) {
    out.push({
      level: 'ok',
      text: `Berat kotor ${num(gross, 3)} kg ≥ berat bersih ${num(net, 3)} kg (selisih ${num(gross - net, 3)} kg).`,
    })
  } else {
    out.push({
      level: 'err',
      text: `Berat kotor (${num(gross, 3)} kg) lebih kecil dari berat bersih (${num(net, 3)} kg).`,
    })
  }

  // 3. Berat bersih vs jumlah di invoice
  if (netInput !== null && Math.abs(netInput - invoiceQty) > 0.0005) {
    out.push({
      level: 'warn',
      text: `Berat bersih (${num(netInput, 3)} kg) berbeda dengan jumlah di invoice (${num(invoiceQty, 3)} kg).`,
    })
  }

  return out
}