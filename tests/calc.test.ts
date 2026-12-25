import { test } from 'node:test'
import assert from 'node:assert/strict'
import { calcPrice } from '../src/lib/calc.ts'
import type { PriceInput } from '../src/lib/calc.ts'

// Angka acuan dihitung terpisah dari rumus di calc.ts
const contoh: PriceInput = {
  qty: 20000, unit: 92000,
  trucking: 6500000, packing: 9000000, handling: 4000000, docs: 2500000,
  margin: 12, duty: 0, fx: 16200, freight: 2100, containers: 1, incoterm: 'CNF',
}

const dekat = (hasil: number, harapan: number) =>
  assert.ok(Math.abs(hasil - harapan) < 0.01, `dapat ${hasil}, seharusnya ${harapan}`)

function price(input: PriceInput) {
  const result = calcPrice(input)
  assert.ok(result)
  return result
}

test('rincian biaya dan margin', () => {
  const r = price(contoh)
  assert.equal(r.base, 1_840_000_000)
  assert.equal(r.costs, 22_000_000)
  assert.equal(r.margin, 223_440_000)
  assert.equal(r.duty, 0)
})

test('FOB, CNF, CIF', () => {
  const r = price(contoh)
  dekat(r.fob, 128730.86)
  dekat(r.cnf, 130830.86)
  dekat(r.insurance, 431.74)
  dekat(r.cif, 131262.61)
})

test('total mengikuti incoterm', () => {
  dekat(price({ ...contoh, incoterm: 'FOB' }).total, 128730.86)
  dekat(price(contoh).total, 130830.86)
  dekat(price({ ...contoh, incoterm: 'CIF' }).total, 131262.61)
})

test('harga per kg', () => {
  dekat(price(contoh).perUnit, 6.54)
})

test('bea keluar dihitung setelah margin', () => {
  const r = price({ ...contoh, duty: 5 })
  assert.equal(r.duty, 104_272_000)
  dekat(r.fob, 135167.41)
})

test('freight dikali jumlah kontainer', () => {
  const r = price({ ...contoh, containers: 3 })
  assert.equal(r.freight, 6300)
  dekat(r.cnf, 135030.86)
})

test('qty nol tidak membuat harga per kg rusak', () => {
  assert.equal(price({ ...contoh, qty: 0 }).perUnit, 0)
})

test('kurs kosong, nol, negatif, atau tidak terbatas tidak menghasilkan harga', () => {
  for (const fx of [0, -1, NaN, Infinity]) {
    assert.equal(calcPrice({ ...contoh, fx }), null)
  }
})
