import { useState } from 'react'
import Calculator from './components/Calculator'
import type { Deal } from './types'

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
  const patch = (p: Partial<Deal>) => setDeal((d) => ({ ...d, ...p }))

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
        {tab === 'calc'
          ? <Calculator deal={deal} onChange={patch} />
          : <p className="empty">Bagian ini dibangun di langkah berikutnya.</p>}
      </main>
    </>
  )
}