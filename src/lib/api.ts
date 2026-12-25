import { supabase } from './supabase'
import { calcPrice } from './calc'
import { today } from './format'
import { BULK } from './packing'
import { packingNumber } from './validate'
import type {
  Customer, Deal, Invoice, PackingDetails, Product, Profile, QStatus, ShipDetails, Shipment,
  ChecklistState, PayMethod,
} from '../types'

export interface DealSummary {
  id: string
  quoteNo: string
  status: QStatus
  buyer: string
  port: string
  product: string
  incoterm: Deal['incoterm']
  total: number | null
  invoiceNo: string | null
  payMethod: Deal['payMethod']
  payDays: number
  createdAt: string
  createdIso: string
}

export interface VersionInfo {
  id: string
  quoteNo: string
  status: QStatus
}

export interface DealData {
  quoteNo: string
  date: string
  deal: Deal
  qStatus: QStatus
  seller: Profile | null
  invoice: Invoice | null
  shipment: Shipment | null
  shipmentId: string | null
  revisionOf: string | null
  versions: VersionInfo[]
}

const fmtDate = (iso: string) =>
  new Date(iso.slice(0, 10) + 'T00:00:00').toLocaleDateString('id-ID', {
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
    payMethod: (r.pay_method ?? 'partial') as PayMethod,
    payAdvance: Number(r.pay_advance_pct ?? 30),
    payDays: Number(r.pay_days ?? 0),
    payNote: String(r.pay_note ?? ''),
  }
}

function dealToRow(d: Deal) {
  const { payMethod, payAdvance, payDays, payNote, ...rest } = d
  return {
    ...rest,
    pay_method: payMethod,
    pay_advance_pct: payAdvance,
    pay_days: payDays,
    pay_note: payNote,
  }
}

// Salinan profil di quotation/invoice; kosong berarti belum pernah disalin
function snapshotToProfile(v: unknown): Profile | null {
  if (!v || typeof v !== 'object' || Object.keys(v).length === 0) return null
  return rowToProfile(v as Record<string, unknown>)
}

function rowToInvoice(i: Record<string, unknown>): Invoice {
  return {
    no: String(i.invoice_no), date: fmtDate(String(i.issued_at)),
    total: Number(i.total_usd), buyer: String(i.buyer), port: String(i.port),
    product: String(i.product), qty: Number(i.qty),
    incoterm: i.incoterm as Invoice['incoterm'],
    seller: snapshotToProfile(i.seller),
  }
}

export async function listDeals(): Promise<DealSummary[]> {
  const { data, error } = await supabase
    .from('deals')
    .select('*, invoices(invoice_no, total_usd)')
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []).map((r) => {
    const deal = rowToDeal(r)
    const invoice = [r.invoices].flat()[0]
    return {
      id: r.id,
      quoteNo: r.quote_no,
      status: r.status as QStatus,
      buyer: deal.buyer,
      port: deal.port,
      product: deal.product,
      incoterm: deal.incoterm,
      total: invoice ? Number(invoice.total_usd) : calcPrice(deal)?.total ?? null,
      payMethod: deal.payMethod,
      payDays: deal.payDays,
      // Relasi satu-ke-satu dikirim sebagai objek, bukan array
      invoiceNo: invoice?.invoice_no ?? null,
      createdAt: fmtDate(r.created_at),
      createdIso: String(r.created_at).slice(0, 10),
    }
  })
}

export async function createDeal(initial: Deal, revisionOf?: string): Promise<string> {
  const { data, error } = await supabase
    .from('deals')
    .insert({ status: 0, ...dealToRow(initial), ...(revisionOf ? { revision_of: revisionOf } : {}) })
    .select('id')
    .single()
  if (error || !data) throw error ?? new Error('Quotation gagal dibuat')
  return data.id
}

export async function loadDeal(id: string): Promise<DealData> {
  const found = await supabase.from('deals').select('*').eq('id', id).single()
  if (found.error) throw found.error
  const row = found.data

  const rootId: string = row.revision_of ?? row.id
  const ver = await supabase
    .from('deals')
    .select('id, quote_no, revision, status')
    .or(`id.eq.${rootId},revision_of.eq.${rootId}`)
    .order('revision', { ascending: true })
  if (ver.error) throw ver.error
  const versions: VersionInfo[] = (ver.data ?? []).map((v) => ({
    id: v.id, quoteNo: v.quote_no, status: v.status as QStatus,
  }))

  const inv = await supabase.from('invoices').select('*').eq('deal_id', id).maybeSingle()
  if (inv.error) throw inv.error

  let invoice: Invoice | null = null
  let shipment: Shipment | null = null
  let shipmentId: string | null = null

  if (inv.data) {
    invoice = rowToInvoice(inv.data)
    const sh = await supabase.from('shipments').select('*').eq('invoice_id', inv.data.id).maybeSingle()
    if (sh.error) throw sh.error
    if (sh.data) {
      shipmentId = sh.data.id
      shipment = rowToShipment(sh.data)
    }
  }

  return {
    quoteNo: row.quote_no, date: fmtDate(row.created_at),
    deal: rowToDeal(row), qStatus: row.status as QStatus,
    seller: row.status > 0 ? snapshotToProfile(row.seller) : null,
    revisionOf: row.revision_of ?? null, versions,
    invoice, shipment, shipmentId,
  }
}

export async function saveDraft(id: string, deal: Deal) {
  const { error } = await supabase.from('deals').update(dealToRow(deal)).eq('id', id).eq('status', 0)
  if (error) throw error
}

export async function changeQuoteStatus(id: string, deal: Deal, status: 1 | 2) {
  const update = status === 1 ? { ...dealToRow(deal), status } : { status }
  const { data, error } = await supabase.from('deals').update(update)
    .eq('id', id).eq('status', status - 1).select('id').maybeSingle()
  if (error) throw error
  if (!data) throw new Error('Status quotation sudah berubah. Muat ulang halaman.')
}

function rowToShipment(row: Record<string, unknown>): Shipment {
  return {
    step: Number(row.step),
    dates: (row.dates ?? []) as string[],
    departedOn: row.departed_on ? String(row.departed_on) : null,
    details: rowToDetails(row),
    packing: rowToPacking(row),
    checklist: (row.checklist ?? {}) as ChecklistState,
  }
}

export async function createInvoice(dealId: string) {
  const { data, error } = await supabase.rpc('issue_invoice_with_shipment', {
    p_deal_id: dealId,
    p_initial_date: today(),
  })
  if (error) throw error
  return {
    invoice: rowToInvoice(data.invoice),
    shipment: rowToShipment(data.shipment),
    shipmentId: String(data.shipment.id),
  }
}

export async function saveShipment(id: string, shipment: Shipment) {
  const { data, error } = await supabase.from('shipments')
    .update({ step: shipment.step, dates: shipment.dates, departed_on: shipment.departedOn })
    .eq('id', id).eq('step', shipment.step - 1).select('id').maybeSingle()
  if (error) throw error
  if (!data) throw new Error('Status shipment sudah berubah. Muat ulang halaman.')
}

export async function saveChecklist(id: string, checklist: ChecklistState) {
  const { data, error } = await supabase
    .from('shipments').update({ checklist }).eq('id', id).select('id')
  if (error) throw error
  if (!data || data.length === 0) throw new Error('Tidak ada baris shipment yang diperbarui')
}

export const emptyProfile: Profile = {
  name: '', address: '', phone: '', email: '', taxId: '',
  bankName: '', bankAccountName: '', bankAccountNo: '', bankSwift: '',
}

export function rowToProfile(r: Record<string, unknown>): Profile {
  const s = (k: string) => String(r[k] ?? '')
  return {
    name: s('name'), address: s('address'), phone: s('phone'), email: s('email'),
    taxId: s('tax_id'), bankName: s('bank_name'),
    bankAccountName: s('bank_account_name'), bankAccountNo: s('bank_account_no'),
    bankSwift: s('bank_swift'),
  }
}

export async function loadProfile(): Promise<Profile> {
  const { data, error } = await supabase.from('company_profiles').select('*').maybeSingle()
  if (error) throw error
  return data ? rowToProfile(data) : emptyProfile
}

export async function saveProfile(p: Profile) {
  const { data: u, error: ue } = await supabase.auth.getUser()
  if (ue || !u.user) throw ue ?? new Error('Belum login')
  const { error } = await supabase.from('company_profiles').upsert(
    {
      owner_id: u.user.id,
      name: p.name, address: p.address, phone: p.phone, email: p.email,
      tax_id: p.taxId, bank_name: p.bankName,
      bank_account_name: p.bankAccountName, bank_account_no: p.bankAccountNo,
      bank_swift: p.bankSwift,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'owner_id' },
  )
  if (error) throw error
}

export async function loadCustomers(): Promise<Customer[]> {
  const { data, error } = await supabase.from('customers').select('*').order('name')
  if (error) throw error
  return (data ?? []).map((r) => ({
    id: r.id, name: r.name, country: r.country, port: r.port,
    address: r.address, email: r.email,
  }))
}

export async function saveCustomer(v: Record<string, string>) {
  const row = {
    name: (v.name ?? '').trim(), country: v.country ?? '', port: v.port ?? '',
    address: v.address ?? '', email: v.email ?? '',
  }
  if (!row.name) throw new Error('Nama buyer wajib diisi')
  if (v.id) {
    const { error } = await supabase.from('customers').update(row).eq('id', v.id)
    if (error) throw error
  } else {
    const { error } = await supabase.from('customers').insert(row)
    if (error) throw error
  }
}

export async function deleteCustomer(id: string) {
  const { error } = await supabase.from('customers').delete().eq('id', id)
  if (error) throw error
}

export async function loadProducts(): Promise<Product[]> {
  const { data, error } = await supabase.from('products').select('*').order('name')
  if (error) throw error
  return (data ?? []).map((r) => ({
    id: r.id, name: r.name, hsCode: r.hs_code, unitPrice: String(r.unit_price),
  }))
}

export async function saveProduct(v: Record<string, string>) {
  const row = {
    name: (v.name ?? '').trim(), hs_code: v.hsCode ?? '',
    unit_price: Number(v.unitPrice) || 0,
  }
  if (!row.name) throw new Error('Nama produk wajib diisi')
  if (v.id) {
    const { error } = await supabase.from('products').update(row).eq('id', v.id)
    if (error) throw error
  } else {
    const { error } = await supabase.from('products').insert(row)
    if (error) throw error
  }
}

export async function deleteProduct(id: string) {
  const { error } = await supabase.from('products').delete().eq('id', id)
  if (error) throw error
}

function rowToDetails(r: Record<string, unknown>): ShipDetails {
  return {
    blNo: String(r.bl_no ?? ''),
    containerNo: String(r.container_no ?? ''),
    vessel: String(r.vessel ?? ''),
    etd: r.etd ? String(r.etd) : '',
    eta: r.eta ? String(r.eta) : '',
  }
}

export async function saveShipmentDetails(id: string, d: ShipDetails) {
  const { data, error } = await supabase
    .from('shipments')
    .update({
      bl_no: d.blNo, container_no: d.containerNo, vessel: d.vessel,
      etd: d.etd || null, eta: d.eta || null,
    })
    .eq('id', id)
    .select('id')
  if (error) throw error
  if (!data || data.length === 0) {
    throw new Error('Tidak ada baris shipment yang diperbarui')
  }
}

export interface ShipmentSummary {
  dealId: string
  step: number
  etd: string
}

export async function loadShipments(): Promise<ShipmentSummary[]> {
  const [sh, inv] = await Promise.all([
    supabase.from('shipments').select('invoice_id, step, etd'),
    supabase.from('invoices').select('id, deal_id'),
  ])
  if (sh.error) throw sh.error
  if (inv.error) throw inv.error
  const dealOf = new Map((inv.data ?? []).map((i) => [String(i.id), String(i.deal_id)]))
  return (sh.data ?? []).map((r) => ({
    dealId: dealOf.get(String(r.invoice_id)) ?? '',
    step: Number(r.step),
    etd: r.etd ? String(r.etd) : '',
  }))
}

export async function deleteDeal(id: string) {
  const { data, error } = await supabase.from('deals').delete().eq('id', id).select('id')
  if (error?.code === '23503') throw new Error('Hapus dulu dokumen di tab Dokumen, baru draft bisa dihapus')
  if (error) throw error
  if (!data || data.length === 0) throw new Error('Quotation tidak bisa dihapus')
}

function rowToPacking(r: Record<string, unknown>): PackingDetails {
  const s = (v: unknown) => (v === null || v === undefined ? '' : String(v))
  return {
    packType: s(r.pack_type),
    packCount: s(r.pack_count),
    unitKg: s(r.pack_unit_kg),
    netKg: s(r.net_kg),
    grossKg: s(r.gross_kg),
    cbm: s(r.cbm),
    marks: s(r.marks),
  }
}

export async function savePacking(id: string, p: PackingDetails) {
  const bulk = p.packType === BULK
  const { data, error } = await supabase
    .from('shipments')
    .update({
      pack_type: p.packType,
      pack_count: bulk ? null : packingNumber(p.packCount, 'Jumlah kemasan', true),
      net_kg: packingNumber(p.netKg, 'Berat bersih'),
      gross_kg: packingNumber(p.grossKg, 'Berat kotor'),
      cbm: packingNumber(p.cbm, 'Volume'),
      marks: p.marks,
      pack_unit_kg: bulk ? null : packingNumber(p.unitKg, 'Berat per kemasan'),
    })
    .eq('id', id)
    .select('id')
  if (error) throw error
  if (!data || data.length === 0) throw new Error('Tidak ada baris shipment yang diperbarui')
}