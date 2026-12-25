import { useEffect, useState } from 'react'
import type { DealTab } from '../DealPage'
import { listDeals, loadShipments } from '../lib/api'
import type { DealSummary, ShipmentSummary } from '../lib/api'
import { loadReceivables } from '../lib/dues'
import type { Receivable } from '../lib/dues'
import { resolveDue, todayIso } from '../lib/dueDate'
import { usd } from '../lib/format'
import { SHIPMENT_STEPS } from '../lib/shipmentChecklist'

const STATUS = ['Draft', 'Terkirim', 'Disetujui']
const formatDay = (iso: string) => new Date(iso + 'T00:00:00').toLocaleDateString('id-ID', {
  day: 'numeric', month: 'short',
})

interface Props {
  onOpen: (id: string, tab?: DealTab) => void
  onSeeAll: () => void
}

interface Attention {
  deal: DealSummary
  tab: DealTab
  title: string
  detail: string
  date?: string
  urgent?: boolean
}

export default function Dashboard({ onOpen, onSeeAll }: Props) {
  const [deals, setDeals] = useState<DealSummary[] | null>(null)
  const [shipments, setShipments] = useState<ShipmentSummary[] | null>(null)
  const [bills, setBills] = useState<Receivable[] | null>(null)
  const [errors, setErrors] = useState<string[] | null>(null)

  useEffect(() => {
    let cancelled = false
    Promise.allSettled([listDeals(), loadShipments(), loadReceivables()]).then(([dealResult, shipmentResult, billResult]) => {
      if (cancelled) return
      if (dealResult.status === 'fulfilled') setDeals(dealResult.value)
      if (shipmentResult.status === 'fulfilled') setShipments(shipmentResult.value)
      if (billResult.status === 'fulfilled') setBills(billResult.value)
      setErrors([
        dealResult.status === 'rejected' ? 'Deal gagal dimuat.' : '',
        shipmentResult.status === 'rejected' ? 'Shipment gagal dimuat.' : '',
        billResult.status === 'rejected' ? 'Tagihan gagal dimuat.' : '',
      ].filter(Boolean))
    })
    return () => { cancelled = true }
  }, [])

  if (!errors) return <p className="empty" role="status">Memuat ringkasan ekspor...</p>

  const dealById = new Map((deals ?? []).map((deal) => [deal.id, deal]))
  const today = todayIso()
  const soon = new Date()
  soon.setDate(soon.getDate() + 7)
  const soonIso = soon.toLocaleDateString('sv-SE')
  const quotes = deals?.filter((deal) => !deal.invoiceNo)
  const active = shipments?.filter((shipment) => shipment.step < SHIPMENT_STEPS.length - 1)
  const shipTodos = (active ?? []).flatMap((shipment) => {
    const deal = dealById.get(shipment.dealId)
    return deal ? [{ shipment, deal }] : []
  })
  const upcoming = shipTodos
    .filter(({ shipment }) => shipment.step < 3 && shipment.etd >= today)
    .sort((a, b) => a.shipment.etd.localeCompare(b.shipment.etd))[0]
  const receivables = (bills ?? []).flatMap((bill) => {
    const deal = dealById.get(bill.dealId)
    if (!deal || bill.restCents <= 0) return []
    const due = resolveDue(deal.payMethod, deal.payDays, bill.dueOn, bill.departedOn, bill.acceptedOn)
    return due ? [{ deal, due, restCents: bill.restCents }] : []
  })
  const lateCents = receivables.reduce((sum, bill) => sum + (bill.due < today ? bill.restCents : 0), 0)
  const todos: Attention[] = [
    ...receivables.filter(({ due }) => due <= soonIso).map(({ deal, due, restCents }): Attention => ({
      deal, tab: 'inv', title: due < today ? 'Tindak lanjuti pembayaran' : 'Cek tagihan jatuh tempo',
      detail: usd(restCents / 100), date: due, urgent: due < today,
    })),
    ...shipTodos.map(({ deal, shipment }): Attention => ({
      deal, tab: 'ship', title: shipment.step >= 3 ? 'Pantau shipment' : shipment.etd && shipment.etd < today
        ? 'Cek jadwal keberangkatan' : 'Siapkan shipment',
      detail: SHIPMENT_STEPS[shipment.step] ?? 'Shipment',
      date: shipment.step < 3 ? shipment.etd : undefined,
    })),
    ...(quotes ?? []).map((deal): Attention => ({
      deal, tab: deal.status === 0 ? 'calc' : 'qt',
      title: ['Lengkapi quotation', 'Tunggu jawaban buyer', 'Terbitkan invoice'][deal.status],
      detail: STATUS[deal.status],
    })),
  ]
  todos.sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'))

  return (
    <div className="dash">
      {errors.length > 0 && <p className="err" role="alert">{errors.join(' ')}</p>}
      <dl className="dashboard-metrics card" aria-label="Ringkasan deal">
        <div><dt>Quotation terbuka</dt><dd>{quotes?.length ?? 'Belum tersedia'}</dd></div>
        <div><dt>Shipment berjalan</dt><dd>{active?.length ?? 'Belum tersedia'}</dd></div>
        <div className={lateCents ? 'overdue-metric' : undefined}>
          <dt>Tagihan lewat tempo</dt><dd>{bills && deals ? usd(lateCents / 100) : 'Belum tersedia'}</dd>
        </div>
      </dl>

      <div className="dashboard-overview">
        <section className="card attention" aria-labelledby="attention-title">
          <h2 id="attention-title">Perlu tindakan</h2>
          {todos.length === 0 ? <p className="sub">{errors.length ? 'Coba lagi setelah data tersedia.' : 'Belum ada tindakan yang perlu dikerjakan.'}</p> : (
            <ul>
              {todos.slice(0, 5).map(({ deal, tab, title, detail, date, urgent }) => (
                <li key={deal.id + tab} className={urgent ? 'urgent' : undefined}>
                  <div>
                    <button type="button" className="link action-link" onClick={() => onOpen(deal.id, tab)}
                      aria-label={title + ': ' + deal.quoteNo}>{title}</button>
                    <p>{[deal.buyer, deal.quoteNo, detail].filter(Boolean).join(' · ')}</p>
                  </div>
                  {date && <time dateTime={date}>{urgent ? 'Lewat tempo · ' : ''}{formatDay(date)}</time>}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="route-panel" aria-labelledby="next-shipment">
          <div className="route-head">
            <h2 id="next-shipment">Shipment berikutnya</h2>
            {upcoming && <time dateTime={upcoming.shipment.etd}>{formatDay(upcoming.shipment.etd)}</time>}
          </div>
          {upcoming ? <>
            <div className="route-destination">
              <span>Pelabuhan tujuan</span>
              <strong>{upcoming.deal.port || 'Belum diisi'}</strong>
            </div>
            <div className="route-line" aria-hidden="true" />
            <dl className="route-data">
              <div><dt>Kargo</dt><dd>{upcoming.deal.product}</dd></div>
              <div><dt>Status</dt><dd>{SHIPMENT_STEPS[upcoming.shipment.step]}</dd></div>
            </dl>
            <button type="button" className="btn route-button" onClick={() => onOpen(upcoming.deal.id, 'ship')}>
              Lihat shipment
            </button>
          </> : <p>{!active || !deals ? 'Jadwal belum tersedia.' : 'Belum ada jadwal keberangkatan berikutnya.'}</p>}
        </section>
      </div>

      <section className="card recent-deals" aria-labelledby="recent-deals-title">
        <div className="head">
          <h2 id="recent-deals-title">Deal terbaru</h2>
          <button type="button" className="link" onClick={onSeeAll}>Lihat semua deal</button>
        </div>
        {!deals?.length ? (
          <p className="empty">{deals ? 'Belum ada deal. Buat deal baru untuk mulai.' : 'Daftar deal belum tersedia.'}</p>
        ) : (
          <div className="scroll">
            <table>
              <thead>
                <tr><th scope="col">Buyer / produk</th><th scope="col">Tujuan</th><th scope="col">Status</th><th scope="col" className="r">Nilai deal</th></tr>
              </thead>
              <tbody>
                {deals.slice(0, 5).map((deal) => (
                  <tr key={deal.id}>
                    <td><button type="button" className="link" onClick={() => onOpen(deal.id)}
                      aria-label={'Buka ' + deal.quoteNo}>{[deal.buyer, deal.product].filter(Boolean).join(' · ') || deal.quoteNo}</button>
                      <div className="mut">{deal.quoteNo}</div></td>
                    <td data-label="Tujuan">{deal.port || 'Belum diisi'}</td>
                    <td data-label="Status">{deal.invoiceNo ? <span className="chip ok">Invoice {deal.invoiceNo}</span>
                      : <span className="chip">{STATUS[deal.status]}</span>}</td>
                    <td className="r" data-label="Nilai deal">{deal.total === null ? 'Belum dihitung' : usd(deal.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
