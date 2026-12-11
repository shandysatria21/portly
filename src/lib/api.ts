import { supabase } from './supabase'
import { today } from './format'
import type { Deal, Invoice, QStatus, Shipment } from '../types'

export interface Workspace {
  dealId: string
  deal: Deal
  qStatus: QStatus
  invoice: Invoice | null
  shipment: Shipment | null
  shipmentId: string | null
}

const fmtDate = (iso: string) =>
  new Date(iso + 'T00:00:00').toLocaleDateString('id-ID', {
    day: 'numeric', month: 'short', year: 'numeric',
  })

function rowToDeal(r: Record<string, unknown>): Deal {
  const n = (k: string) => Number(r[k])
  return {
    buyer: String(r.buyer), port: String(r.port), product: String(r.product),
    qty: n('qty'), unit: n('unit'),
    trucking: n('trucking'), packing: n('packing'), handling: n('handling'), docs: n('docs'),
    margin: n('margin'), duty: n('duty'), fx: n('fx'),
    freight: n('freight'), containers: n('containers'),
    incoterm: r.incoterm as Deal['incoterm'],
  }
}

async function doLoad(initial: Deal): Promise<Workspace> {
  const found = await supabase
    .from('deals').select('*').order('created_at', { ascending: false }).limit(1).maybeSingle()
  if (found.error) throw found.error

  let row = found.data
  if (!row) {
    const created = await supabase
      .from('deals').insert({ quote_no: 'QT-2026-0001', status: 0, ...initial }).select().single()
    if (created.error) throw created.error
    row = created.data
  }

  const inv = await supabase.from('invoices').select('*').eq('deal_id', row.id).maybeSingle()
  if (inv.error) throw inv.error

  let invoice: Invoice | null = null
  let shipment: Shipment | null = null
  let shipmentId: string | null = null

  if (inv.data) {
    const i = inv.data
    invoice = {
      no: i.invoice_no, date: fmtDate(i.issued_at), total: Number(i.total_usd),
      buyer: i.buyer, port: i.port, product: i.product,
      qty: Number(i.qty), incoterm: i.incoterm,
    }
    const sh = await supabase.from('shipments').select('*').eq('invoice_id', i.id).maybeSingle()
    if (sh.error) throw sh.error
    if (sh.data) {
      shipmentId = sh.data.id
      shipment = { step: sh.data.step, dates: sh.data.dates }
    }
  }

  return {
    dealId: row.id, deal: rowToDeal(row), qStatus: row.status as QStatus,
    invoice, shipment, shipmentId,
  }
}

// Berbagi satu proses saat dipanggil dua kali bersamaan (React dev mode),
// supaya deal pertama tidak terbuat ganda.
let inflight: Promise<Workspace> | null = null
export function loadWorkspace(initial: Deal): Promise<Workspace> {
  inflight ??= doLoad(initial).finally(() => { inflight = null })
  return inflight
}

export async function saveDeal(id: string, deal: Deal, status: QStatus) {
  const { error } = await supabase.from('deals').update({ ...deal, status }).eq('id', id)
  if (error) throw error
}

export async function createInvoice(dealId: string, inv: Invoice): Promise<string> {
  const made = await supabase.from('invoices').insert({
    deal_id: dealId, invoice_no: inv.no, total_usd: inv.total,
    buyer: inv.buyer, port: inv.port, product: inv.product,
    qty: inv.qty, incoterm: inv.incoterm,
  }).select('id').single()
  if (made.error || !made.data) throw made.error ?? new Error('Invoice gagal dibuat')

  const sh = await supabase.from('shipments')
    .insert({ invoice_id: made.data.id, step: 0, dates: [today()] }).select('id').single()
  if (sh.error || !sh.data) throw sh.error ?? new Error('Shipment gagal dibuat')
  return sh.data.id
}

export async function saveShipment(id: string, s: Shipment) {
  const { error } = await supabase.from('shipments').update({ step: s.step, dates: s.dates }).eq('id', id)
  if (error) throw error
}