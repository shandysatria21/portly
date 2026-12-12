import { useState } from 'react'
import type { FormEvent } from 'react'
import { emptyPacking } from '../lib/defaults'
import { num, printAs } from '../lib/format'
import type { Invoice, PackingDetails, Profile, Shipment } from '../types'
import DocMeta from './DocMeta'
import IconButton from './IconButton'
import Letterhead from './Letterhead'

interface Props {
  invoice: Invoice | null
  shipment: Shipment | null
  seller: Profile
  onSave: (p: PackingDetails) => Promise<void>
}

const fmt = (iso: string) =>
  iso
    ? new Date(iso + 'T00:00:00').toLocaleDateString('id-ID', {
        day: 'numeric', month: 'short', year: 'numeric',
      })
    : '-'

export default function PackingView({ invoice, shipment, seller, onSave }: Props) {
  const [p, setP] = useState<PackingDetails>(shipment?.packing ?? emptyPacking)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  if (!invoice || !shipment) {
    return (
      <div className="card doc">
        <div className="empty">Packing list tersedia setelah invoice terbit.</div>
      </div>
    )
  }

  const plNo = invoice.no.replace('INV', 'PL')
  const d = shipment.details
  const net = p.netKg === '' ? invoice.qty : Number(p.netKg)
  const kemasan = [p.packCount, p.packType].filter(Boolean).join(' ') || '-'

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setMsg('')
    try {
      await onSave(p)
      setMsg('Tersimpan.')
    } catch (err) {
      setMsg('Gagal menyimpan: ' + (err as Error).message)
    }
    setBusy(false)
  }

  const field = (key: keyof PackingDetails, label: string, type = 'text', full = false) => (
    <div className={full ? 'full' : ''}>
      <label htmlFor={'pk-' + key}>{label}</label>
      <input id={'pk-' + key} type={type} value={p[key]}
        onChange={(e) => setP({ ...p, [key]: e.target.value })} />
    </div>
  )

  return (
    <div className="card doc">
      <form className="no-print" onSubmit={submit}>
        <h3>Isi detail kemasan</h3>
        <div className="row">
          {field('packType', 'Jenis kemasan (misal: karung goni 60 kg)', 'text', true)}
          {field('packCount', 'Jumlah kemasan', 'number')}
          {field('netKg', `Berat bersih (kg), kosong = ${num(invoice.qty)}`, 'number')}
          {field('grossKg', 'Berat kotor (kg)', 'number')}
          {field('cbm', 'Volume (CBM)', 'number')}
          <div className="full">
            <label htmlFor="pk-marks">Shipping marks</label>
            <textarea id="pk-marks" value={p.marks}
              onChange={(e) => setP({ ...p, marks: e.target.value })} />
          </div>
        </div>
        <div className="bar">
          <IconButton icon="save" label="Simpan packing list" type="submit" disabled={busy} />
          <IconButton icon="print" label="Cetak / simpan PDF" onClick={() => printAs(plNo)} />
        </div>
        {msg && <p className="sub" style={{ marginTop: 10 }}>{msg}</p>}
        <hr className="sep" />
      </form>

      <Letterhead seller={seller} />
      <div className="dochead"><b>Packing list</b></div>
      <DocMeta buyer={invoice.buyer} port={invoice.port} no={plNo} date={invoice.date} />
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>Deskripsi</th><th>Kemasan</th>
              <th className="r">Berat bersih (kg)</th>
              <th className="r">Berat kotor (kg)</th>
              <th className="r">Volume (CBM)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{invoice.product}</td>
              <td>{kemasan}</td>
              <td className="r">{num(net, 2)}</td>
              <td className="r">{p.grossKg === '' ? '-' : num(Number(p.grossKg), 2)}</td>
              <td className="r">{p.cbm === '' ? '-' : num(Number(p.cbm), 3)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h3>Pengiriman</h3>
      <div className="meta">
        <div><span>Nomor kontainer</span>{d.containerNo || '-'}</div>
        <div><span>Nomor B/L</span>{d.blNo || '-'}</div>
        <div><span>Kapal</span>{d.vessel || '-'}</div>
        <div><span>ETD</span>{fmt(d.etd)}</div>
      </div>

      {p.marks && (
        <>
          <h3>Shipping marks</h3>
          <p className="pre" style={{ margin: 0 }}>{p.marks}</p>
        </>
      )}
    </div>
  )
}