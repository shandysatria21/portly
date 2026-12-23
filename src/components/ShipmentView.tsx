import { useState } from 'react'
import type { FormEvent } from 'react'
import { emptyDetails } from '../lib/defaults'
import { blockingItems, buildChecklist } from '../lib/shipmentChecklist'
import type { Invoice, ShipDetails, Shipment } from '../types'
import IconButton from './IconButton'
import ShipmentChecklist from './ShipmentChecklist'

const STEPS = [
  'Booking dikonfirmasi',
  'Stuffing kontainer',
  'Gate-in pelabuhan',
  'Kapal berangkat',
  'Transit',
  'Kapal tiba',
  'Barang diterima buyer',
]

interface Props {
  invoice: Invoice | null
  shipment: Shipment | null
  onAdvance: () => void
  onToggleCheck: (id: string, checked: boolean) => void
  onSaveDetails: (d: ShipDetails) => Promise<void>
}

const fmt = (iso: string) =>
  iso
    ? new Date(iso + 'T00:00:00').toLocaleDateString('id-ID', {
        day: 'numeric', month: 'short', year: 'numeric',
      })
    : '-'

export default function ShipmentView({ invoice, shipment, onAdvance, onToggleCheck, onSaveDetails }: Props) {
  const [d, setD] = useState<ShipDetails>(shipment?.details ?? emptyDetails)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  if (!invoice || !shipment) {
    return (
      <div className="card doc">
        <div className="empty">Shipment muncul setelah invoice terbit.</div>
      </div>
    )
  }

  const done = shipment.step >= STEPS.length - 1
  const saved = shipment.details
  const items = buildChecklist(invoice, shipment)
  const blocking = done ? [] : blockingItems(items, shipment.step + 1)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setMsg('')
    try {
      await onSaveDetails(d)
      setMsg('Tersimpan.')
    } catch (err) {
      setMsg('Gagal menyimpan: ' + (err as Error).message)
    }
    setBusy(false)
  }

  return (
    <div className="card doc">
      <div className="dochead">
        <b>Shipment {invoice.no.replace('INV', 'SHP')}</b>
        <span className={'chip' + (done ? ' ok' : '')}>
          {done ? 'Selesai' : STEPS[shipment.step]}
        </span>
      </div>
      <p className="sub">
        {invoice.product} ke {invoice.port}
        {(saved.etd || saved.eta) && ` · ETD ${fmt(saved.etd)} · ETA ${fmt(saved.eta)}`}
      </p>

      <form onSubmit={submit}>
        <h3>Detail pengiriman</h3>
        <div className="row">
          <div>
            <label htmlFor="blNo">Nomor B/L</label>
            <input id="blNo" type="text" value={d.blNo}
              onChange={(e) => setD({ ...d, blNo: e.target.value })} />
          </div>
          <div>
            <label htmlFor="containerNo">Nomor kontainer</label>
            <input id="containerNo" type="text" value={d.containerNo}
              onChange={(e) => setD({ ...d, containerNo: e.target.value })} />
          </div>
          <div className="full">
            <label htmlFor="vessel">Nama kapal</label>
            <input id="vessel" type="text" value={d.vessel}
              onChange={(e) => setD({ ...d, vessel: e.target.value })} />
          </div>
          <div>
            <label htmlFor="etd">ETD (berangkat)</label>
            <input id="etd" type="date" value={d.etd}
              onChange={(e) => setD({ ...d, etd: e.target.value })} />
          </div>
          <div>
            <label htmlFor="eta">ETA (tiba)</label>
            <input id="eta" type="date" value={d.eta}
              onChange={(e) => setD({ ...d, eta: e.target.value })} />
          </div>
        </div>
        <div className="bar">
          <IconButton icon="save" label="Simpan detail" type="submit" disabled={busy} />
        </div>
        {msg && <p className="sub" style={{ marginTop: 10 }}>{msg}</p>}
      </form>

      <ShipmentChecklist items={items} onToggle={onToggleCheck} disabled={done} />

      <h3>Status</h3>
      <ul className="tl">
        {STEPS.map((s, i) => {
          const state =
            i < shipment.step || (done && i === shipment.step)
              ? 'done'
              : i === shipment.step
                ? 'now'
                : ''
          return (
            <li key={s} className={state}>
              <span>{s}</span>
              <small>{shipment.dates[i] ?? ''}</small>
            </li>
          )
        })}
      </ul>
      {blocking.length > 0 && (
        <p className="sub">
          Lengkapi dulu sebelum ke {STEPS[shipment.step + 1]}:{' '}
          {blocking.map((item) => item.label).join(', ')}.
        </p>
      )}
      <div className="bar">
        <IconButton icon="next" tone="pri" label="Majukan status"
          disabled={done || blocking.length > 0} onClick={onAdvance} />
      </div>
    </div>
  )
}