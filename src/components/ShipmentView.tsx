import type { Invoice, Shipment } from '../types'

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
}

export default function ShipmentView({ invoice, shipment, onAdvance }: Props) {
  if (!invoice || !shipment) {
    return (
      <div className="card doc">
        <div className="empty">Shipment muncul setelah invoice terbit.</div>
      </div>
    )
  }

  const done = shipment.step >= STEPS.length - 1

  return (
    <div className="card doc">
      <div className="dochead">
        <b>Shipment {invoice.no.replace('INV', 'SHP')}</b>
        <span className={'chip' + (done ? ' ok' : '')}>
          {done ? 'Selesai' : STEPS[shipment.step]}
        </span>
      </div>
      <p className="sub">{invoice.product} ke {invoice.port}</p>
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
      <div className="bar">
        <button className="btn pri" disabled={done} onClick={onAdvance}>
          Majukan status
        </button>
      </div>
    </div>
  )
}