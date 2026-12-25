import assert from 'node:assert/strict'
import { test } from 'node:test'
import { resolveDue } from '../src/lib/dueDate.ts'
import { quoteError } from '../src/lib/quoteValidation.ts'
import { buildChecklist } from '../src/lib/shipmentChecklist.ts'
import { packingChecks, packingNumber } from '../src/lib/validate.ts'
import { packCountFor } from '../src/lib/packing.ts'
import type { Deal, Invoice, PackingDetails, Shipment } from '../src/types.ts'

const deal: Deal = {
  buyer: 'Buyer', port: 'Tokyo', product: 'Kopi', qty: 101, unit: 92_000,
  trucking: 0, packing: 0, handling: 0, docs: 0, margin: 12, duty: 0,
  fx: 16_200, freight: 2_100, containers: 1, incoterm: 'CNF',
  payMethod: 'oa', payAdvance: 0, payDays: 30, payNote: '',
}

const packing: PackingDetails = {
  packType: 'Karung', packCount: '5', unitKg: '25', netKg: '', grossKg: '105', cbm: '', marks: '',
}
const invoice: Invoice = {
  no: 'INV-1', date: '', total: 100, buyer: 'Buyer', port: 'Tokyo', product: 'Kopi',
  qty: 101, incoterm: 'FOB', seller: null,
}

function packingReady(patch: Partial<PackingDetails>, qty = invoice.qty) {
  const shipment: Shipment = {
    step: 1, dates: [], departedOn: null, checklist: {},
    details: { blNo: '', containerNo: '', vessel: '', etd: '', eta: '' },
    packing: { ...packing, ...patch },
  }
  return buildChecklist({ ...invoice, qty }, shipment).find((item) => item.id === 'packing')?.done
}

test('quotation hanya siap diterbitkan jika data komersial dan kurs valid', () => {
  assert.equal(quoteError(deal), null)
  for (const changes of [{ fx: 0 }, { fx: Infinity }, { buyer: ' ' }, { qty: 0 }, { containers: 0 }]) {
    assert.ok(quoteError({ ...deal, ...changes }))
  }
})

test('packing menerima kemasan terakhir yang tidak penuh dan barang curah', () => {
  assert.deepEqual(packCountFor(101, 25), { count: 5, lastKg: 1 })
  assert.equal(packingReady({}), true)
  assert.equal(packingReady({ packType: 'Curah', packCount: '', unitKg: '' }), true)
})

test('packing invalid tidak lolos gate-in', () => {
  assert.equal(packingReady({ packCount: '0', unitKg: '0' }), false)
  assert.equal(packingReady({ packCount: '2.5', unitKg: '40' }, 100), false)
  assert.equal(packingReady({ packType: 'Curah', netKg: '0', grossKg: '0' }), false)
  assert.equal(packingReady({ packType: '' }), false)
  assert.equal(packingReady({ grossKg: '100' }), false)
  assert.equal(packingReady({ grossKg: 'Infinity' }), false)
  assert.equal(packingReady({ packCount: '4' }), false)
  assert.throws(() => packingNumber('2.5', 'Jumlah kemasan', true), /bilangan bulat positif/)
})

test('selisih berat aktual dengan invoice tetap terlihat tanpa menyamarkan packing valid', () => {
  const checks = packingChecks({ ...packing, netKg: '100' }, 101)
  assert.equal(checks.some((check) => check.level === 'warn'), true)
})

test('open account dihitung dari keberangkatan aktual dan D/A dari akseptasi', () => {
  assert.equal(resolveDue('oa', 30, null, '2026-12-10', null), '2027-01-09')
  assert.equal(resolveDue('da', 30, null, '2026-12-10', '2026-12-15'), '2027-01-14')
  assert.equal(resolveDue('da', 0, null, null, '2026-12-15'), '2026-12-15')
  assert.equal(resolveDue('oa', 1, null, '2024-02-28', null), '2024-02-29')
})

test('tanggal kesepakatan mengalahkan hitungan dan pemicu yang belum diketahui tidak jatuh tempo', () => {
  assert.equal(resolveDue('oa', 30, '2027-02-01', '2026-12-10', null), '2027-02-01')
  assert.equal(resolveDue('oa', 30, null, null, '2026-12-15'), null)
  assert.equal(resolveDue('da', 30, null, '2026-12-10', null), null)
  assert.equal(resolveDue('lc', 30, null, '2026-12-10', null), null)
  assert.equal(resolveDue('oa', 30, null, '2026-02-30', null), null)
})
