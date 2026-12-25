import { useEffect, useState } from 'react'
import { deleteDeal, listDeals } from '../lib/api'
import type { DealSummary } from '../lib/api'
import { downloadCsv } from '../lib/csv'
import { usd } from '../lib/format'
import IconButton from './IconButton'

const STATUS = ['Draft', 'Terkirim', 'Disetujui']

export type StatusFilter = 'all' | 'draft' | 'sent' | 'approved' | 'invoiced'

interface Props {
  initialStatus?: StatusFilter // pilihan filter dari sidebar
  onOpen: (id: string) => void
  onCreate: () => void
  creating: boolean
}

export default function DealList({ initialStatus = 'all', onOpen, onCreate, creating }: Props) {
  const [rows, setRows] = useState<DealSummary[] | null>(null)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<StatusFilter>(initialStatus)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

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

  const all = rows ?? []
  const q = query.trim().toLowerCase()
  const filtered = all.filter((r) => {
    if (q && !`${r.quoteNo} ${r.buyer} ${r.product}`.toLowerCase().includes(q)) return false
    if (status === 'draft' && r.status !== 0) return false
    if (status === 'sent' && r.status !== 1) return false
    if (status === 'approved' && !(r.status === 2 && !r.invoiceNo)) return false
    if (status === 'invoiced' && !r.invoiceNo) return false
    if (from && r.createdIso < from) return false
    if (to && r.createdIso > to) return false
    return true
  })
  const hasFilter = q !== '' || status !== 'all' || from !== '' || to !== ''

  const reset = () => {
    setQuery('')
    setStatus('all')
    setFrom('')
    setTo('')
  }

  const exportCsv = () => {
    const head = ['Nomor', 'Tanggal', 'Buyer', 'Produk', 'Incoterm', 'Total (USD)', 'Status', 'Invoice']
    const body = filtered.map((r) => [
      r.quoteNo,
      r.createdIso,
      r.buyer,
      r.product,
      r.incoterm,
      r.total?.toFixed(2).replace('.', ',') ?? '',
      r.invoiceNo ? 'Sudah invoice' : STATUS[r.status],
      r.invoiceNo ?? '',
    ])
    downloadCsv(`quotation-${new Date().toISOString().slice(0, 10)}.csv`, [head, ...body])
  }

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

      {all.length > 0 && (
        <>
          <div className="filters">
            <div className="f grow2">
              <label htmlFor="flt-q">Cari</label>
              <input id="flt-q" type="search" placeholder="Nomor, buyer, atau produk"
                value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
            <div className="f">
              <label htmlFor="flt-st">Status</label>
              <select id="flt-st" value={status} onChange={(e) => setStatus(e.target.value as StatusFilter)}>
                <option value="all">Semua</option>
                <option value="draft">Draft</option>
                <option value="sent">Terkirim</option>
                <option value="approved">Disetujui, belum invoice</option>
                <option value="invoiced">Sudah invoice</option>
              </select>
            </div>
            <div className="f">
              <label htmlFor="flt-from">Dari</label>
              <input id="flt-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            </div>
            <div className="f">
              <label htmlFor="flt-to">Sampai</label>
              <input id="flt-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
            </div>
            <IconButton icon="x" label="Reset filter" onClick={reset} disabled={!hasFilter} />
            <IconButton icon="download" label="Ekspor ke CSV (Excel)" onClick={exportCsv}
              disabled={filtered.length === 0} />
          </div>
          <p className="count">Menampilkan {filtered.length} dari {all.length} quotation</p>
        </>
      )}

      {all.length === 0 && <div className="empty">Belum ada quotation.</div>}
      {all.length > 0 && filtered.length === 0 && (
        <div className="empty">Tidak ada quotation yang cocok dengan filter.</div>
      )}
      {filtered.length > 0 && (
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Nomor</th><th>Buyer</th><th>Produk</th>
                <th className="r">Total</th><th>Status</th><th>Tanggal</th><th />
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id}>
                  <td><button className="link" onClick={() => onOpen(r.id)}>{r.quoteNo}</button></td>
                  <td>{r.buyer}</td>
                  <td>{r.product}</td>
                  <td className="r">{r.total === null ? 'Belum dihitung' : usd(r.total)} <span className="mut">{r.incoterm}</span></td>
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