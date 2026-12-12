import { useEffect, useState } from 'react'
import { deleteDeal, listDeals } from '../lib/api'
import type { DealSummary } from '../lib/api'
import { usd } from '../lib/format'
import IconButton from './IconButton'

const STATUS = ['Draft', 'Terkirim', 'Disetujui']

interface Props {
  onOpen: (id: string) => void
  onCreate: () => void
  creating: boolean
}

export default function DealList({ onOpen, onCreate, creating }: Props) {
  const [rows, setRows] = useState<DealSummary[] | null>(null)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let cancelled = false
    listDeals()
      .then((r) => { if (!cancelled) setRows(r) })
      .catch((e: Error) => { if (!cancelled) setError(e.message) })
    return () => { cancelled = true }
  }, [version])

  async function del(r: DealSummary) {
    if (!window.confirm(`Hapus draft ${r.quoteNo}? Tindakan ini tidak bisa dibatalkan.`)) return
    setError('')
    try {
      await deleteDeal(r.id)
      setVersion((v) => v + 1)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  if (!rows && !error) return <p className="empty">Memuat data...</p>

  return (
    <div className="card">
      <div className="head">
        <div>
          <h2>Quotation</h2>
          <p className="sub" style={{ margin: 0 }}>Pilih satu untuk dibuka, atau buat yang baru.</p>
        </div>
        <IconButton icon="plus" tone="pri" label="Quotation baru" onClick={onCreate} disabled={creating} />
      </div>
      {error && <p className="err">Ada masalah: {error}</p>}
      {rows && rows.length === 0 && <div className="empty">Belum ada quotation.</div>}
      {rows && rows.length > 0 && (
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Nomor</th><th>Buyer</th><th>Produk</th>
                <th className="r">Total</th><th>Status</th><th>Tanggal</th><th />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td><button className="link" onClick={() => onOpen(r.id)}>{r.quoteNo}</button></td>
                  <td>{r.buyer}</td>
                  <td>{r.product}</td>
                  <td className="r">{usd(r.total)} <span className="mut">{r.incoterm}</span></td>
                  <td>
                    {r.invoiceNo
                      ? <span className="chip ok">Invoice {r.invoiceNo}</span>
                      : <span className="chip">{STATUS[r.status]}</span>}
                  </td>
                  <td>{r.createdAt}</td>
                  <td>
                    <div className="actions">
                      {r.status === 0 && (
                        <IconButton icon="trash" tone="danger" label="Hapus draft" onClick={() => del(r)} />
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}