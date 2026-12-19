import { usd } from './format'
import type { Deal, PayMethod } from '../types'

export interface PayMethodInfo {
  id: PayMethod
  label: string
  hint: string
  risk: string
}

export const PAY_METHODS: PayMethodInfo[] = [
  {
    id: 'advance',
    label: 'Pembayaran di muka (advance payment)',
    hint: 'Buyer membayar penuh atau sebagian sebelum pengiriman.',
    risk: 'Gambaran risiko bagi eksportir: paling rendah.',
  },
  {
    id: 'lc',
    label: 'Letter of Credit (L/C)',
    hint: 'Bank menjamin pembayaran setelah eksportir menyerahkan dokumen yang sesuai syarat L/C.',
    risk: 'Gambaran risiko: rendah, selama dokumen sesuai.',
  },
  {
    id: 'dp',
    label: 'Documents against Payment (D/P)',
    hint: 'Bank menyerahkan dokumen kepada buyer hanya setelah buyer membayar.',
    risk: 'Gambaran risiko: sedang.',
  },
  {
    id: 'da',
    label: 'Documents against Acceptance (D/A)',
    hint: 'Dokumen diserahkan setelah buyer menerima wesel, pembayaran jatuh tempo kemudian.',
    risk: 'Gambaran risiko: lebih tinggi.',
  },
  {
    id: 'oa',
    label: 'Open account',
    hint: 'Barang dikirim lebih dulu, buyer membayar sesuai tempo kredit setelah pengiriman.',
    risk: 'Gambaran risiko: paling tinggi.',
  },
  {
    id: 'partial',
    label: 'Pembayaran bertahap (partial payment)',
    hint: 'Pembayaran dibagi, misalnya uang muka lalu sisanya terhadap dokumen.',
    risk: 'Gambaran risiko: tergantung porsi uang muka.',
  },
]

export interface PayTerms {
  rows: { label: string; value: string }[]
  note: string
}

// Teks ketentuan pembayaran untuk dokumen (quotation, proforma)
export function paymentLines(deal: Deal, total: number): PayTerms {
  const method = PAY_METHODS.find((m) => m.id === deal.payMethod)
  const pct = Math.min(100, Math.max(0, deal.payAdvance))
  const first = total * (pct / 100)
  const rest = total - first
  const days = Math.max(0, Math.round(deal.payDays))
  const rows: { label: string; value: string }[] = [{ label: 'Metode', value: method?.label ?? '-' }]
  let note = ''

  switch (deal.payMethod) {
    case 'advance':
      rows.push({ label: `Dibayar di muka (${pct}%)`, value: usd(first) })
      if (pct < 100) rows.push({ label: `Sisa (${100 - pct}%), sebelum pengiriman`, value: usd(rest) })
      note = 'Pembayaran dilakukan sebelum barang dikirim.'
      break
    case 'partial':
      rows.push({ label: `Uang muka (${pct}%)`, value: usd(first) })
      rows.push({ label: `Pelunasan (${100 - pct}%), terhadap dokumen`, value: usd(rest) })
      break
    case 'lc':
      rows.push({ label: 'Tenor', value: days === 0 ? 'At sight' : `Usance ${days} hari` })
      rows.push({ label: 'Nilai L/C', value: usd(total) })
      note = 'Dibayar oleh bank setelah dokumen yang sesuai syarat L/C diserahkan.'
      break
    case 'dp':
      rows.push({ label: 'Nilai', value: usd(total) })
      note = 'Bank menyerahkan dokumen kepada buyer setelah pembayaran dilakukan.'
      break
    case 'da':
      rows.push({
        label: 'Jatuh tempo',
        value: days === 0 ? 'Saat akseptasi' : `${days} hari setelah akseptasi`,
      })
      rows.push({ label: 'Nilai', value: usd(total) })
      note = 'Dokumen diserahkan setelah buyer menerima wesel.'
      break
    case 'oa':
      rows.push({
        label: 'Tempo kredit',
        value: days === 0 ? 'Segera setelah pengiriman' : `${days} hari setelah pengiriman`,
      })
      rows.push({ label: 'Nilai', value: usd(total) })
      note = 'Barang dikirim lebih dulu, buyer membayar sesuai tempo kredit.'
      break
  }

  const extra = deal.payNote.trim()
  if (extra) note = note ? `${note} ${extra}` : extra
  return { rows, note }
}