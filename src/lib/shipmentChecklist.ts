import { packingChecks } from './validate.ts'
import type { Invoice, Shipment } from '../types'

export const SHIPMENT_STEPS = [
  'Booking dikonfirmasi', 'Stuffing kontainer', 'Gate-in pelabuhan', 'Kapal berangkat',
  'Transit', 'Kapal tiba', 'Barang diterima buyer',
] as const

export interface ChecklistItem {
  id: string
  label: string
  done: boolean
  auto: boolean
  stage: number // wajib sebelum masuk tahap ini (indeks STEPS di ShipmentView)
}

const filled = (v: string) => v.trim() !== ''

export function buildChecklist(invoice: Invoice, shipment: Shipment): ChecklistItem[] {
  const { details: d, packing: p, checklist } = shipment
  const packingOk = packingChecks(p, invoice.qty).every((c) => c.level !== 'err')

  const auto = (id: string, stage: number, label: string, done: boolean): ChecklistItem =>
    ({ id, stage, label, done, auto: true })
  const manual = (id: string, stage: number, label: string): ChecklistItem =>
    ({ id, stage, label, done: Boolean(checklist[id]), auto: false })

  const items = [
    manual('stuffing', 2, 'Stuffing selesai'),
    auto('packing', 2, 'Packing list lengkap dan valid', packingOk),
    auto('container', 2, 'Nomor kontainer terisi', filled(d.containerNo)),
    manual('peb', 2, 'PEB sudah diajukan'),
    manual('npe', 2, 'NPE sudah terbit'),
    auto('vessel', 3, 'Nama kapal terisi', filled(d.vessel)),
    auto('etd', 3, 'ETD terisi', filled(d.etd)),
    auto('bl', 4, 'Nomor B/L terisi', filled(d.blNo)),
    auto('eta', 5, 'ETA terisi', filled(d.eta)),
  ]

  if (['CIF', 'CIP'].includes(invoice.incoterm)) {
    items.push(manual('insurance', 3, 'Polis asuransi sudah ada'))
  }

  return items.sort((a, b) => a.stage - b.stage)
}

export const blockingItems = (items: ChecklistItem[], nextStep: number) =>
  items.filter((i) => !i.done && i.stage <= nextStep)