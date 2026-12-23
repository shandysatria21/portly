import { useEffect, useState } from 'react'
import { listDeals, loadShipmentSteps } from '../lib/api'
import type { DealSummary } from '../lib/api'
import { usd } from '../lib/format'
import type { MonthPoint } from '../types'
import BarChart from './BarChart'
import Icon from './Icon'
import IconButton from './IconButton'

const STATUS = ['Draft', 'Terkirim', 'Disetujui']

interface Props {
  onOpen: (id: string) => void
  onSeeAll: () => void
}

const sum = (a: DealSummary[]) => a.reduce((t, d) => t + d.total, 0)

// Nilai quotation per bulan (6 bulan terakhir), dan bagian yang sudah jadi invoice
function buildMonthly(deals: DealSummary[]): MonthPoint[] {
  const now = new Date()
  const out: MonthPoint[] = []
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    const inMonth = deals.filter((x) => x.createdIso.startsWith(key))
    out.push({
      label: d.toLocaleDateString('id-ID', { month: 'short' }),
      a: sum(inMonth),
      b: sum(inMonth.filter((x) => x.invoiceNo)),
    })
  }
  return out
}

export default function Dashboard({ onOpen, onSeeAll }: Props) {
  const [deals, setDeals] = useState<DealSummary[] | null>(null)
  const [steps, setSteps] = useState<number[]>([])
  const [monthly, setMonthly] = useState<MonthPoint[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    Promise.all([listDeals(), loadShipmentSteps()])
      .then(([d, s]) => {
        if (cancelled) return
        setDeals(d)
        setSteps(s)
        setMonthly(buildMonthly(d))
      })
      .catch((e: Error) => {
        if (cancelled) return
        setError(e.message)
        setDeals([])
      })
    return () => { cancelled = true }
  }, [])

  if (!deals) return <p className="empty">Memuat data...</p>

  const draft = deals.filter((d) => d.status === 0)
  const sent = deals.filter((d) => d.status === 1)
  const approved = deals.filter((d) => d.status === 2 && !d.invoiceNo)
  const invoiced = deals.filter((d) => d.invoiceNo)
  const running = steps.filter((s) => s < 6).length
  const total = deals.length
  const todos = [
    ...approved.map((d) => ({ d, text: 'Disetujui, terbitkan invoice' })),
    ...sent.map((d) => ({ d, text: 'Terkirim, menunggu jawaban buyer' })),
    ...draft.map((d) => ({ d, text: 'Draft belum dikirim' })),
  ].slice(0, 5)

  const parts = [
    { label: 'Draft', n: draft.length, color: 'var(--s-draft)' },
    { label: 'Terkirim', n: sent.length, color: 'var(--s-sent)' },
    { label: 'Disetujui', n: approved.length, color: 'var(--s-appr)' },
    { label: 'Sudah invoice', n: invoiced.length, color: 'var(--s-inv)' },
  ]
  let acc = 0
  const stops = parts
    .filter((p) => p.n > 0)
    .map((p) => {
      const from = acc
      acc += (p.n / total) * 360
      return `${p.color} ${from}deg ${acc}deg`
    })
  const ring = total > 0 ? `conic-gradient(${stops.join(', ')})` : 'var(--line)'

  const kpis = [
    { tone: 'blue', icon: 'quote', label: 'Total quotation', tag: 'Semua', value: String(total), sub: `${draft.length} masih draft` },
    { tone: 'green', icon: 'send', label: 'Menunggu buyer', tag: 'Terkirim', value: usd(sum(sent)), sub: `${sent.length} quotation` },
    { tone: 'teal', icon: 'check', label: 'Disetujui', tag: 'Belum invoice', value: usd(sum(approved)), sub: `${approved.length} quotation` },
    { tone: 'orange', icon: 'invoice', label: 'Invoice terbit', tag: 'Invoice', value: usd(sum(invoiced)), sub: `${invoiced.length} invoice` },
    { tone: 'purple', icon: 'ship', label: 'Shipment berjalan', tag: 'Shipment', value: String(running), sub: `${steps.length - running} sudah selesai` },
    { tone: 'yellow', icon: 'draft', label: 'Nilai draft', tag: 'Draft', value: usd(sum(draft)), sub: `${draft.length} quotation` },
  ]

  return (
    <>
      {error && <p className="err">Ada masalah: {error}</p>}
      {todos.length > 0 && (
        <div className="card todo">
          <h2>Perlu tindakan</h2>
          <ul>
            {todos.map(({ d, text }) => (
              <li key={d.id}>
                <div>
                  <b>{d.buyer}</b>
                  <span>{d.quoteNo} · {text}</span>
                </div>
                <IconButton icon="next" label={'Buka ' + d.quoteNo} onClick={() => onOpen(d.id)} />
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="kpis">
        <div className="kpi donut-card">
          <h3 style={{ margin: '0 0 12px', color: 'var(--ink)', fontSize: 15 }}>Status quotation</h3>
          <div className="donut" style={{ background: ring }}>
            <div className="donut-c">
              <div><small>Total</small><b>{total}</b></div>
            </div>
          </div>
          <ul className="legend">
            {parts.map((p) => (
              <li key={p.label}><i style={{ background: p.color }} />{p.label}<b>{p.n}</b></li>
            ))}
          </ul>
        </div>
        {kpis.map((k) => (
          <div key={k.label} className={'kpi ' + k.tone}>
            <div className="kpi-top">
              <span className="kpi-ic"><Icon name={k.icon} /></span>
              <span className="lbl">{k.label}</span>
              <span className="tag">{k.tag}</span>
            </div>
            <div className="kpi-val">{k.value}</div>
            <small>{k.sub}</small>
          </div>
        ))}
      </div>

      <div className="card" style={{ marginBottom: 22 }}>
        <div className="head">
          <div>
            <h2>Nilai per bulan</h2>
            <p className="sub" style={{ margin: 0 }}>6 bulan terakhir, dalam USD.</p>
          </div>
          <div className="leg">
            <span><i style={{ background: 'var(--s-sent)' }} />Nilai quotation</span>
            <span><i style={{ background: 'var(--s-inv)' }} />Sudah jadi invoice</span>
          </div>
        </div>
        <BarChart data={monthly} />
      </div>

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
                    <td className="r">{usd(r.total)}</td>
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
    </>
  )
}