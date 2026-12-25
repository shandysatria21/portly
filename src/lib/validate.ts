import { BULK, packCountFor } from './packing.ts'
import type { PackingDetails } from '../types.ts'

export type CheckLevel = 'ok' | 'warn' | 'err'

export interface Check {
  level: CheckLevel
  text: string
}

const num = (n: number) => n.toLocaleString('id-ID', { maximumFractionDigits: 3 })

export function packingNumber(value: string, label: string, whole = false): number | null {
  if (!value.trim()) return null
  const n = Number(value)
  if (!Number.isFinite(n) || n <= 0 || (whole && !Number.isSafeInteger(n))) {
    throw new Error(whole ? `${label} harus bilangan bulat positif.` : `${label} harus lebih besar dari nol.`)
  }
  return n
}

export function packingChecks(p: PackingDetails, invoiceQty: number): Check[] {
  const checks: Check[] = []
  const read = (value: string, label: string, required: boolean, whole = false) => {
    try {
      const result = packingNumber(value, label, whole)
      if (result === null && required) checks.push({ level: 'err', text: `Isi ${label.toLowerCase()}.` })
      return result
    } catch (error) {
      checks.push({ level: 'err', text: (error as Error).message })
      return null
    }
  }

  const bulk = p.packType === BULK
  if (!p.packType.trim()) checks.push({ level: 'err', text: 'Pilih jenis kemasan atau curah.' })
  const count = bulk ? null : read(p.packCount, 'Jumlah kemasan', true, true)
  const unit = bulk ? null : read(p.unitKg, 'Berat per kemasan', true)
  const gross = read(p.grossKg, 'Berat kotor', true)
  const net = p.netKg.trim() ? read(p.netKg, 'Berat bersih', true) : invoiceQty
  read(p.cbm, 'Volume', false)

  if (net === null) return checks
  if (!Number.isFinite(net) || net <= 0) {
    checks.push({ level: 'err', text: 'Isi berat bersih yang lebih besar dari nol.' })
    return checks
  }

  if (count !== null && unit !== null) {
    const expected = packCountFor(net, unit)
    if (!expected || count !== expected.count) {
      checks.push({ level: 'err', text: 'Jumlah kemasan tidak sesuai dengan berat bersih dan isi per kemasan.' })
    } else if (expected.lastKg > 0) {
      checks.push({ level: 'ok', text: `Kemasan terakhir berisi ${num(expected.lastKg)} kg.` })
    }
  }
  if (gross !== null && gross < net) {
    checks.push({ level: 'err', text: 'Berat kotor harus sama dengan atau lebih besar dari berat bersih.' })
  }
  if (Math.abs(net - invoiceQty) > 0.0005) {
    checks.push({ level: 'warn', text: `Berat bersih ${num(net)} kg berbeda dari invoice ${num(invoiceQty)} kg.` })
  }
  if (checks.length === 0) checks.push({ level: 'ok', text: 'Data packing lengkap dan beratnya konsisten.' })
  return checks
}
