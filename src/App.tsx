import { useState } from 'react'
import Calculator from './components/Calculator'
import InvoiceView from './components/InvoiceView'
import Quotation from './components/Quotation'
import ShipmentView from './components/ShipmentView'
import { calcPrice } from './lib/calc'
import { today } from './lib/format'
import type { Deal, Invoice, QStatus, Shipment } from './types'

const TABS = [
  ['calc', 'Kalkulator harga'],
  ['qt', 'Quotation'],
  ['inv', 'Invoice'],
  ['ship', 'Shipment'],
] as const
type Tab = (typeof TABS)[number][0]

const initialDeal: Deal = {
  buyer: 'Tokyo Foods Co., Ltd.', port: 'Tokyo, Japan',
  product: 'Kopi Arabika Gayo, green bean',
  qty: 20000, unit: 92000,
  trucking: 6500000, packing: 9000000, handling: 4000000, docs: 2500000,
  margin: 12, duty: 0, fx: 16200, freight: 2100, containers: 1, incoterm: 'CNF',
}

export default function App() {
  const [tab, setTab] = useState<Tab>('calc')
  const [deal, setDeal] = useState<Deal>(initialDeal)
  const [qStatus, setQStatus] = useState<QStatus>(0)
  const [invoice, setInvoice] = useState<Invoice | null>(null)
  const [shipment, setShipment] = useState<Shipment | null>(null)

  const patch = (p: Partial<Deal>) => setDeal((d) => ({ ...d, ...p }))

    const issueInvoice = () => {
    setInvoice({
      no: 'INV-2026-0001',
      date: today(),
      total: calcPrice(deal).total,
      buyer: deal.buyer,
      port: deal.port,
      product: deal.product,
      qty: deal.qty,
      incoterm: deal.incoterm,
    })
    setShipment({ step: 0, dates: [today()] })
    setTab('inv')
  }

  const advanceShipment = () =>
    setShipment((s) => {
      if (!s || s.step >= 6) return s
      const next = s.step + 1
      const dates = [...s.dates]
      dates[next] = today()
      return { step: next, dates }
    })

  return (
    <>
      <header>
        <div className="logo">Portly</div>
        <nav>
          {TABS.map(([id, label]) => (
            <button key={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>
              {label}
            </button>
          ))}
        </nav>
      </header>
      <main>
        {tab === 'calc' && <Calculator deal={deal} onChange={patch} />}
        {tab === 'qt' && (
          <Quotation deal={deal} status={qStatus} hasInvoice={!!invoice}
            onStatus={setQStatus} onIssue={issueInvoice} />
        )}
        {tab === 'inv' && <InvoiceView invoice={invoice} />}
        {tab === 'ship' && (<ShipmentView invoice={invoice} shipment={shipment} onAdvance={advanceShipment} />
        )}
      </main>
    </>
  )
}