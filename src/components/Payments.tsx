import { useEffect, useState } from 'react'
import { usd } from '../lib/format'
import { addPayment, deletePayment, loadPayments } from '../lib/payments'
import type { Payment } from '../lib/payments'
import IconButton from './IconButton'

const todayIso = () => new Date().toLocaleDateString('sv-SE')

export default function Payments({ dealId, total }: { dealId: string; total: number }) {
  const [data, setData] = useState<{ invoiceId: string; rows: Payment[] } | null>(null)
  const [version, setVersion] = useState(0)
  const [date, setDate] = useState(todayIso)
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    loadPayments(dealId)
      .then((d) => { if (!cancelled) setData(d) })
      .catch((e: Error) => { if (!cancelled) setError(e.message) })
    return () => { cancelled = true }
  }, [dealId, version])

  // Dihitung dalam sen supaya tidak meleset karena pembulatan
  const paid = (data?.rows ?? []).reduce((t, p) => t + Math.round(p.amount * 100), 0)
  const rest = Math.round(total * 100) - paid
  const value = Math.round(Number(amount) * 100) / 100
  const status = paid === 0 ? 'Belum dibayar' : rest > 0 ? 'Sebagian' : rest === 0 ? 'Lunas' : 'Lebih bayar'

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
    await addPayment(data.invoiceId, { paidOn: date, amount: value, note: note.trim() })
    setAmount('')
    setNote('')
  })

  const remove = (p: Payment) => {
    if (window.confirm(`Hapus pembayaran ${usd(p.amount)}?`)) void run(() => deletePayment(p.id))
  }

  return (
    <div className="card no-print" style={{ maxWidth: 780, margin: '16px auto 0' }}>
      <div className="head">
        <h2>Pembayaran</h2>
        {data && <span className={'chip' + (rest <= 0 ? ' ok' : '')}>{status}</span>}
      </div>
      {error && <p className="err">Ada masalah: {error}</p>}
      {data && (
        <>
          <p className="sub">Diterima {usd(paid / 100)} dari {usd(total)}. Sisa {usd(Math.max(0, rest) / 100)}.</p>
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
              <label htmlFor="pay-amount">Jumlah (USD)</label>
              <input id="pay-amount" type="number" min="0" step="0.01" value={amount}
                onChange={(e) => setAmount(e.target.value)} />
            </div>
            <div className="f grow2">
              <label htmlFor="pay-note">Catatan</label>
              <input id="pay-note" value={note} placeholder="Misalnya uang muka"
                onChange={(e) => setNote(e.target.value)} />
            </div>
            <IconButton icon="plus" tone="pri" label="Tambah pembayaran" onClick={add}
              disabled={busy || !date || !(value > 0)} />
          </div>
        </>
      )}
    </div>
  )
}
