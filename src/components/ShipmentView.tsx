import { useState } from 'react'
import { emptyDetails } from '../lib/defaults'
import { blockingItems, buildChecklist, SHIPMENT_STEPS } from '../lib/shipmentChecklist'
import { useAutoSave } from '../lib/useAutoSave'
import type { Invoice, ShipDetails, Shipment } from '../types'
import IconButton from './IconButton'
import ShipmentChecklist from './ShipmentChecklist'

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

  const done = shipment.step >= SHIPMENT_STEPS.length - 1
  const saved = shipment.details
  const items = buildChecklist(invoice, shipment)
  const blocking = done ? [] : blockingItems(items, shipment.step + 1)

  const next = shipment.step + 1
  const shown = items.filter((i) => i.stage <= Math.max(next, 2))

  return (
    <>
      <div className="shipment-layout">
        <div className="shipment-overview">
          <section className="route-panel" aria-labelledby="route-title">
            <div className="route-head">
              <h2 id="route-title">Shipment {invoice.no.replace('INV', 'SHP')}</h2>
              {saved.etd && <time dateTime={saved.etd}>ETD {fmt(saved.etd)}</time>}
            </div>
            <div className="route-destination">
              <span>Pelabuhan tujuan</span>
              <strong>{invoice.port || 'Belum diisi'}</strong>
            </div>
            <div className="route-line" aria-hidden="true" />
            <dl className="route-data">
              <div><dt>Kargo</dt><dd>{invoice.product}</dd></div>
              {saved.vessel && <div><dt>Kapal</dt><dd>{saved.vessel}</dd></div>}
              {saved.eta && <div><dt>ETA</dt><dd>{fmt(saved.eta)}</dd></div>}
            </dl>
          </section>
          <section className="card" aria-labelledby="shipment-progress">
            <h2 id="shipment-progress">Tahap shipment</h2>
            <ol className="shipment-steps">
              {SHIPMENT_STEPS.map((step, i) => (
                <li key={step} className={i < shipment.step ? 'done' : undefined}
                  aria-current={i === shipment.step ? 'step' : undefined}>
                  <span>{step}</span>
                  {shipment.dates[i] && <small>{shipment.dates[i]}</small>}
                </li>
              ))}
            </ol>
          </section>
        </div>

        <div className="shipment-overview">
          <div className="card">
            <h2>{done ? 'Checklist shipment' : SHIPMENT_STEPS[next]}</h2>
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
      </div>
    </>
  )
}
