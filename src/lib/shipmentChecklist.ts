export type ChecklistState = Record<string, boolean>

export type ChecklistInput = {
  incoterm: string
  invoiceIssued: boolean
  packingValid: boolean
  blNumber?: string | null
  containerNumber?: string | null
  vessel?: string | null
  etd?: string | null
  eta?: string | null
}

export type ChecklistItem = {
  id: string
  label: string
  done: boolean
  auto: boolean
}

const filled = (value?: string | null) => Boolean(value?.trim())

export function buildChecklist(
  input: ChecklistInput,
  manual: ChecklistState,
): ChecklistItem[] {
  const auto = (id: string, label: string, done: boolean): ChecklistItem => ({
    id, label, done, auto: true,
  })
  const check = (id: string, label: string): ChecklistItem => ({
    id, label, done: Boolean(manual[id]), auto: false,
  })

  const items = [
    auto('invoice', 'Invoice sudah terbit', input.invoiceIssued),
    auto('packing', 'Packing list lengkap dan valid', input.packingValid),
    check('booking', 'Booking kapal terkonfirmasi'),
    check('peb', 'PEB sudah diajukan'),
    check('npe', 'NPE sudah terbit'),
    check('stuffing', 'Stuffing selesai'),
    auto('container', 'Nomor kontainer terisi', filled(input.containerNumber)),
    auto('vessel', 'Nama kapal terisi', filled(input.vessel)),
    auto('etd', 'ETD terisi', filled(input.etd)),
    auto('eta', 'ETA terisi', filled(input.eta)),
    auto('bl', 'Nomor B/L terisi', filled(input.blNumber)),
  ]

  if (['CIF', 'CIP'].includes(input.incoterm)) {
    items.push(check('insurance', 'Polis asuransi sudah ada'))
  }

  return items
}