import { useState } from 'react'
import { emptyDetails } from '../lib/defaults'
import { blockingItems, buildChecklist } from '../lib/shipmentChecklist'
import { useAutoSave } from '../lib/useAutoSave'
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
  advancing: boolean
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

export default function ShipmentView({ invoice, shipment, advancing, onAdvance, onToggleCheck, onSaveDetails }: Props) {
  const [d, setD] = useState<ShipDetails>(shipment?.details ?? emptyDetails)
  const msg = useAutoSave(d, onSaveDetails)

  if (!invoice || !shipment) {
    return (
      <div className="card doc">
        <div className="empty">{invoice
          ? 'Belum ada shipment untuk invoice ini.'
          : 'Shipment muncul setelah invoice terbit.'}</div>
      </div>
    )
  }

  const done = shipment.step >= STEPS.length - 1
  const saved = shipment.details
  const items = buildChecklist(invoice, shipment)
  const blocking = done ? [] : blockingItems(items, shipment.step + 1)

  const next = shipment.step + 1
  const shown = items.filter((i) => i.stage <= Math.max(next, 2))

  return (
    <>
      <div className="card">
        <div className="dochead">
          <b>Shipment {invoice.no.replace('INV', 'SHP')}</b>
          <span className={'chip' + (done ? ' ok' : '')}>{done ? 'Selesai' : STEPS[shipment.step]}</span>
        </div>
        <p className="sub">
          {invoice.product} ke {invoice.port}
          {(saved.etd || saved.eta) && ` · ETD ${fmt(saved.etd)} · ETA ${fmt(saved.eta)}`}
        </p>
        <ol className="steps">
          {STEPS.map((s, i) => (
            <li key={s} className={i < shipment.step || (done && i === shipment.step) ? 'done' : i === shipment.step ? 'now' : ''}>
              <span>{s}</span>
              <small>{shipment.dates[i] ?? ''}</small>
            </li>
          ))}
        </ol>
      </div>

      <div className="split">
        <div className="card">
          {!done && <h2>Berikutnya: {STEPS[next]}</h2>}
          <ShipmentChecklist items={done ? items : shown} onToggle={onToggleCheck} disabled={done} />
          {blocking.length > 0 && (
            <p className="sub">Kurang: {blocking.map((item) => item.label).join(', ')}.</p>
          )}
          <div className="bar">
            <IconButton icon="next" tone="pri" label="Majukan status"
              disabled={done || advancing || blocking.length > 0} onClick={onAdvance} />
          </div>
        </div>

        <form className="card" onSubmit={(e) => e.preventDefault()}>
          <h2>Detail pengiriman</h2>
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
          <p className="sub" role="status">{msg}</p>
        </form>
      </div>
    </>
  )
}
