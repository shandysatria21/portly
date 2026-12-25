import { useEffect, useState } from 'react'
import { listDeals, loadShipments } from '../lib/api'
import type { DealSummary, ShipmentSummary } from '../lib/api'
import { loadReceivables } from '../lib/dues'
import { resolveDue, todayIso } from '../lib/dueDate'
import type { Receivable } from '../lib/dues'
import { usd } from '../lib/format'
import IconButton from './IconButton'

const STATUS = ['Draft', 'Terkirim', 'Disetujui']

interface Props {
  onOpen: (id: string) => void
  onSeeAll: () => void
}

const sum = (a: DealSummary[]) => a.reduce((t, d) => t + (d.total ?? 0), 0)

export default function Dashboard({ onOpen, onSeeAll }: Props) {
  const [deals, setDeals] = useState<DealSummary[] | null>(null)
  const [shipments, setShipments] = useState<ShipmentSummary[]>([])
  const [error, setError] = useState('')
  const [bills, setBills] = useState<Receivable[]>([])

  useEffect(() => {
    let cancelled = false
    Promise.all([listDeals(), loadShipments()])
      .then(([d, s]) => {
        if (cancelled) return
        setDeals(d)
        setShipments(s)
      })
      .catch((e: Error) => {
        if (cancelled) return
        setError(e.message)
        setDeals([])
      })
    // Dipisah supaya dashboard tetap tampil kalau tabel pembayaran belum dibuat
    loadReceivables()
      .then((r) => { if (!cancelled) setBills(r) })
      .catch((e: Error) => { if (!cancelled) setError(e.message) })
    return () => { cancelled = true }
  }, [])

  if (!deals) return <p className="empty">Memuat data...</p>

  const draft = deals.filter((d) => d.status === 0)
  const sent = deals.filter((d) => d.status === 1)
  const approved = deals.filter((d) => d.status === 2 && !d.invoiceNo)
  const invoiced = deals.filter((d) => d.invoiceNo)
  const active = shipments.filter((s) => s.step < 6)
  const running = active.length
  const today = todayIso()
  // ETD terdekat di atas, yang belum punya ETD di bawah
  const shipTodos = [...active]
    .sort((a, b) => (a.etd || '9999').localeCompare(b.etd || '9999'))
    .flatMap((s) => {
      const d = deals.find((x) => x.id === s.dealId)
      if (!d) return []
      const date = s.etd && new Date(s.etd + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
      // Tahap 3 = kapal berangkat
      const text = !s.etd ? 'Lengkapi jadwal shipment'
        : s.step >= 3 ? 'Pantau sampai selesai'
        : s.etd < today ? `ETD ${date} sudah lewat, cek jadwal`
        : `ETD ${date}, lengkapi shipment`
      return [{ d, tag: 'Shipment', tone: '', text }]
    })
  // Tagihan yang belum lunas dan jatuh tempo dalam 7 hari atau sudah lewat
  const soon = new Date()
  soon.setDate(soon.getDate() + 7)
  const soonIso = soon.toLocaleDateString('sv-SE')
  const payTodos = bills
    .flatMap((b) => {
      const d = deals.find((x) => x.id === b.dealId)
      if (!d || b.restCents <= 0) return []
      const due = resolveDue(d.payMethod, d.payDays, b.dueOn, b.departedOn, b.acceptedOn)
      return due && due <= soonIso ? [{ d, due, rest: b.restCents / 100 }] : []
    })
    .sort((a, b) => a.due.localeCompare(b.due))
    .map(({ d, due, rest }) => {
      const date = new Date(due + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
      const late = due < today
      return {
        d, tag: 'Tagihan', tone: late ? 'off' : '',
        text: `${late ? 'Lewat tempo sejak' : 'Jatuh tempo'} ${date}, sisa ${usd(rest)}`,
      }
    })
  const todos = [
    ...payTodos,
    ...shipTodos,
    ...approved.map((d) => ({ d, tag: 'Disetujui', tone: 'ok', text: 'Terbitkan invoice' })),
    ...sent.map((d) => ({ d, tag: 'Terkirim', tone: '', text: 'Menunggu jawaban buyer' })),
    ...draft.map((d) => ({ d, tag: 'Draft', tone: 'off', text: 'Draft belum dikirim' })),
  ].slice(0, 5)

  const kpis = [
    { label: 'Draft', value: draft.length, sub: usd(sum(draft)) },
    { label: 'Menunggu buyer', value: sent.length, sub: usd(sum(sent)) },
    { label: 'Disetujui', value: approved.length, sub: usd(sum(approved)) },
    { label: 'Invoice terbit', value: invoiced.length, sub: usd(sum(invoiced)) },
    { label: 'Shipment berjalan', value: running, sub: `${shipments.length - running} selesai` },
  ]

  return (
    <div className="dash">
      {error && <p className="err">Ada masalah: {error}</p>}
      <div className="kpis">
        {kpis.map((k) => (
          <div key={k.label} className="kpi">
            <div className="kpi-top">
              <span className="lbl">{k.label}</span>
            </div>
            <div className="kpi-val">{k.value}</div>
            <small>{k.sub}</small>
          </div>
        ))}
      </div>

      {todos.length > 0 && (
        <div className="card todo">
          <h2>Perlu tindakan</h2>
          <ul>
            {todos.map(({ d, tag, tone, text }) => (
              <li key={d.id + tag}>
                <div>
                  <b>{d.buyer}</b>
                  <span>{d.quoteNo}: {text}</span>
                </div>
                <span className={'chip ' + tone}>{tag}</span>
                <IconButton icon="next" label={'Buka ' + d.quoteNo} onClick={() => onOpen(d.id)} />
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="card">
        <div className="head">
          <h2 style={{ margin: 0 }}>Quotation terbaru</h2>
          <button className="link" onClick={onSeeAll}>Lihat semua</button>
        </div>
        {deals.length === 0 ? (
          <div className="empty">Belum ada quotation. Klik ikon plus untuk mulai.</div>
        ) : (
          <div className="scroll">
            <table>
              <thead>
                <tr><th>Nomor</th><th>Buyer</th><th className="r">Total</th><th>Status</th></tr>
              </thead>
              <tbody>
                {deals.slice(0, 5).map((r) => (
                  <tr key={r.id}>
                    <td><button className="link" onClick={() => onOpen(r.id)}>{r.quoteNo}</button></td>
                    <td>{r.buyer}</td>
                    <td className="r">{r.total === null ? 'Belum dihitung' : usd(r.total)}</td>
                    <td>
                      {r.invoiceNo
                        ? <span className="chip ok">Invoice {r.invoiceNo}</span>
                        : <span className="chip">{STATUS[r.status]}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}