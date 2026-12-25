import { blockingItems, buildChecklist } from './shipmentChecklist'
import type { Deal, Invoice, QStatus, Shipment } from '../types'

export interface NextStep {
  title: string
  help: string
  tab: 'calc' | 'qt' | 'pro' | 'pack' | 'ship'
}

// Panduan satu langkah berikutnya untuk satu deal, dengan bahasa pemula
export function nextStep(
  deal: Deal, status: QStatus, invoice: Invoice | null, shipment: Shipment | null,
): NextStep {
  if (invoice && !shipment) {
    return { tab: 'ship', title: 'Buat shipment', help: 'Invoice sudah terbit. Buat shipment untuk melanjutkan.' }
  }
  if (invoice && shipment) {
    if (shipment.step >= 6) {
      return { tab: 'ship', title: 'Pengiriman selesai', help: 'Pastikan pembayaran dari buyer sudah masuk semua.' }
    }
    const missing = blockingItems(buildChecklist(invoice, shipment), shipment.step + 1)
    if (missing.length === 0) {
      return { tab: 'ship', title: 'Lanjutkan tahap shipment', help: 'Syarat tahap berikutnya sudah lengkap.' }
    }
    const first = missing[0]
    return {
      tab: first.id === 'packing' ? 'pack' : 'ship',
      title: `Lengkapi: ${first.label}`,
      help: ['peb', 'npe'].includes(first.id)
        ? 'PEB adalah pemberitahuan ekspor ke Bea Cukai, NPE adalah persetujuannya.'
        : 'Perlu beres dulu sebelum shipment bisa maju ke tahap berikutnya.',
    }
  }

  if (status === 2) {
    const upfront = deal.payMethod === 'advance' || deal.payMethod === 'partial'
    return upfront
      ? { tab: 'pro', title: 'Kirim proforma dan minta uang muka', help: 'Setelah uang muka masuk, terbitkan invoice dari tab Quotation.' }
      : { tab: 'qt', title: 'Terbitkan invoice', help: 'Invoice jadi dasar packing list dan shipment.' }
  }

  if (status === 1) {
    return { tab: 'qt', title: 'Tunggu jawaban buyer', help: 'Kalau buyer setuju, tandai Disetujui. Kalau minta ubah harga, buat revisi.' }
  }

  const calc = (title: string, help: string): NextStep => ({ tab: 'calc', title, help })
  if (!deal.buyer.trim()) return calc('Isi nama buyer', 'Buyer adalah pembeli di luar negeri.')
  if (!deal.product.trim()) return calc('Isi nama produk', 'Tulis produk yang akan diekspor.')
  if (deal.qty <= 0 || deal.unit <= 0) return calc('Isi jumlah dan harga supplier', 'Keduanya dasar perhitungan harga.')
  if (deal.fx <= 0) return calc('Isi kurs', 'Kurs rupiah per 1 USD.')
  if (deal.margin < 5) return calc('Cek margin', 'Margin di bawah 5%, gampang habis kalau kurs atau biaya berubah.')
  return calc(
    'Periksa harga, lalu kirim quotation',
    'FOB: sampai barang naik kapal. CNF: ditambah ongkos kapal. CIF: ditambah asuransi.',
  )
}
