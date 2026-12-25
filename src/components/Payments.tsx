import { useEffect, useState } from 'react'
import { usd } from '../lib/format'
import { addPayment, deletePayment, loadPayments } from '../lib/payments'
import type { Payment } from '../lib/payments'
import { defaultDue, loadDue, saveDue } from '../lib/dues'
import type { PayMethod } from '../types'
import IconButton from './IconButton'

const todayIso = () => new Date().toLocaleDateString('sv-SE')

const KINDS = { dp: 'Uang muka', termin: 'Termin', full: 'Pelunasan', manual: 'Nominal lain' }
type Kind = keyof typeof KINDS
const PERCENTS = Array.from({ length: 21 }, (_, i) => i * 5) // 0, 5, ... 100

interface Props {
  dealId: string
  total: number
  advance: number // persen uang muka dari kalkulator
  method: PayMethod
  days: number
  onPaid: (paid: { dealId: string; cents: number }) => void
}

export default function Payments({ dealId, total, advance, method, days, onPaid }: Props) {
  const [data, setData] = useState<{ invoiceId: string; issuedAt: string; rows: Payment[] } | null>(null)
  const [due, setDue] = useState<string | null>(null)
  const [version, setVersion] = useState(0)
  const [date, setDate] = useState(todayIso)
  const [amount, setAmount] = useState('')
  const [picked, setPicked] = useState<Kind | null>(null)
  const [pct, setPct] = useState(advance)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    loadPayments(dealId)
      .then(async (d) => {
        if (cancelled) return
        setData(d)
        onPaid({ dealId, cents: d.rows.reduce((t, r) => t + Math.round(r.amount * 100), 0) })
        const saved = await loadDue(d.invoiceId)
        if (!cancelled) setDue(saved)
      })
      .catch((e: Error) => { if (!cancelled) setError(e.message) })
    return () => { cancelled = true }
  }, [dealId, version, onPaid])

  // Dihitung dalam sen supaya tidak meleset karena pembulatan
  const paid = (data?.rows ?? []).reduce((t, p) => t + Math.round(p.amount * 100), 0)
  const rest = Math.round(total * 100) - paid
  // Belum ada pembayaran: mulai dari uang muka. Sudah ada: mulai dari pelunasan.
  const kind: Kind = picked ?? (paid === 0 ? 'dp' : 'full')
  const usesPct = kind === 'dp' || kind === 'termin'
  const share = Math.round((Math.round(total * 100) * pct) / 100)
  const cents = kind === 'manual' ? Math.round(Number(amount) * 100)
    : kind === 'full' ? rest
    : Math.min(share, rest)
  const value = Math.max(0, cents) / 100
  const percents = PERCENTS.includes(pct) ? PERCENTS : [...PERCENTS, pct].sort((a, b) => a - b)
  const status = paid === 0 ? 'Belum dibayar' : rest > 0 ? 'Sebagian' : rest === 0 ? 'Lunas' : 'Lebih bayar'

  const dueOn = due ?? (data ? defaultDue(data.issuedAt, method, days) : '')
  const late = rest > 0 && dueOn !== '' && dueOn < todayIso()

  // Tanggal jatuh tempo langsung tersimpan begitu diganti
  const changeDue = (v: string) => {
    if (!data || !v) return
    setDue(v)
    setError('')
    saveDue(data.invoiceId, v).catch((e: Error) => setError(e.message))
  }

  const run = async (job: () => Promise<void>) => {
    setBusy(true)
    setError('')
    try {
      await job()
      setVersion((v) => v + 1)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const add = () => run(async () => {
    if (!data) return
    const title = kind === 'manual' ? '' : usesPct ? `${KINDS[kind]} ${pct}%` : KINDS[kind]
    const full = [title, note.trim()].filter(Boolean).join(', ')
    await addPayment(data.invoiceId, { paidOn: date, amount: value, note: full })
    setAmount('')
    setPicked(null)
    setNote('')
  })

  const remove = (p: Payment) => {
    if (window.confirm(`Hapus pembayaran ${usd(p.amount)}?`)) void run(() => deletePayment(p.id))
  }

  return (
    <div className="card no-print" style={{ maxWidth: 780, margin: '16px auto 0' }}>
      <div className="head">
        <h2>Pembayaran</h2>
        {data && (
          <span className={'chip' + (rest <= 0 ? ' ok' : '')}>{late ? status + ', lewat tempo' : status}</span>
        )}
      </div>
      {error && <p className="err">Ada masalah: {error}</p>}
      {data && (
        <>
          <p className="sub">Diterima {usd(paid / 100)} dari {usd(total)}. Sisa {usd(Math.max(0, rest) / 100)}.</p>
          {rest > 0 && (
            <div className="filters">
              <div className="f">
                <label htmlFor="pay-due">Jatuh tempo</label>
                <input id="pay-due" type="date" value={dueOn} onChange={(e) => changeDue(e.target.value)} />
              </div>
            </div>
          )}
          {data.rows.length > 0 && (
            <div className="scroll">
              <table>
                <tbody>
                  {data.rows.map((p) => (
                    <tr key={p.id}>
                      <td>{p.paidOn}</td>
                      <td>{p.note}</td>
                      <td className="r">{usd(p.amount)}</td>
                      <td className="r">
                        <IconButton icon="trash" tone="danger" label="Hapus pembayaran"
                          onClick={() => remove(p)} disabled={busy} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="filters" style={{ marginTop: 14 }}>
            <div className="f">
              <label htmlFor="pay-date">Tanggal</label>
              <input id="pay-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="f">
              <label htmlFor="pay-kind">Jenis</label>
              <select id="pay-kind" value={kind} onChange={(e) => setPicked(e.target.value as Kind)}>
                {Object.entries(KINDS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
              </select>
            </div>
            {usesPct && (
              <div className="f">
                <label htmlFor="pay-pct">Persen dari total</label>
                <select id="pay-pct" value={pct} onChange={(e) => setPct(Number(e.target.value))}>
                  {percents.map((n) => <option key={n} value={n}>{n}%</option>)}
                </select>
              </div>
            )}
            <div className="f">
              <label htmlFor="pay-amount">Jumlah (USD)</label>
              <input id="pay-amount" type="number" min="0" step="0.01"
                value={kind === 'manual' ? amount : value.toFixed(2)} readOnly={kind !== 'manual'}
                onChange={(e) => setAmount(e.target.value)} />
            </div>
            <div className="f grow2">
              <label htmlFor="pay-note">Catatan</label>
              <input id="pay-note" value={note} placeholder="Misalnya nama bank"
                onChange={(e) => setNote(e.target.value)} />
            </div>
            <IconButton icon="plus" tone="pri" label="Tambah pembayaran" onClick={add}
              disabled={busy || !date || !(value > 0)} />
          </div>
          {usesPct && share > rest && rest > 0 && (
            <p className="hint">Melebihi sisa tagihan, jadi jumlahnya disamakan dengan sisa.</p>
          )}
        </>
      )}
    </div>
  )
}