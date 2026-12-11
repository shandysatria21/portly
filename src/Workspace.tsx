import { useEffect, useState } from 'react'
import Calculator from './components/Calculator'
import InvoiceView from './components/InvoiceView'
import Quotation from './components/Quotation'
import ShipmentView from './components/ShipmentView'
import { createInvoice, loadWorkspace, saveDeal, saveShipment } from './lib/api'
import { calcPrice } from './lib/calc'
import { today } from './lib/format'
import { supabase } from './lib/supabase'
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

export default function Workspace() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [dealId, setDealId] = useState<string | null>(null)
  const [shipmentId, setShipmentId] = useState<string | null>(null)
  const [tab, setTab] = useState<Tab>('calc')
  const [deal, setDeal] = useState<Deal>(initialDeal)
  const [qStatus, setQStatus] = useState<QStatus>(0)
  const [invoice, setInvoice] = useState<Invoice | null>(null)
  const [shipment, setShipment] = useState<Shipment | null>(null)

  useEffect(() => {
    let cancelled = false
    loadWorkspace(initialDeal)
      .then((w) => {
        if (cancelled) return
        setDealId(w.dealId)
        setDeal(w.deal)
        setQStatus(w.qStatus)
        setInvoice(w.invoice)
        setShipment(w.shipment)
        setShipmentId(w.shipmentId)
      })
      .catch((e: Error) => { if (!cancelled) setError(e.message) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [])

  // Simpan otomatis 0,6 detik setelah perubahan terakhir
  useEffect(() => {
    if (!dealId) return
    const t = setTimeout(() => {
      saveDeal(dealId, deal, qStatus).catch((e: Error) => setError(e.message))
    }, 600)
    return () => clearTimeout(t)
  }, [dealId, deal, qStatus])

  const patch = (p: Partial<Deal>) => setDeal((d) => ({ ...d, ...p }))

  const issueInvoice = async () => {
    if (!dealId) return
    const inv: Invoice = {
      no: 'INV-2026-0001',
      date: today(),
      total: calcPrice(deal).total,
      buyer: deal.buyer,
      port: deal.port,
      product: deal.product,
      qty: deal.qty,
      incoterm: deal.incoterm,
    }
    try {
      const sid = await createInvoice(dealId, inv)
      setInvoice(inv)
      setShipment({ step: 0, dates: [today()] })
      setShipmentId(sid)
      setTab('inv')
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const advanceShipment = () => {
    if (!shipment || !shipmentId || shipment.step >= 6) return
    const next = shipment.step + 1
    const dates = [...shipment.dates]
    dates[next] = today()
    const updated = { step: next, dates }
    setShipment(updated)
    saveShipment(shipmentId, updated).catch((e: Error) => setError(e.message))
  }

  if (loading) return <p className="empty">Memuat data...</p>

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
        <button className="btn spacer" onClick={() => supabase.auth.signOut()}>Keluar</button>
      </header>
      <main>
        {error && <p className="err">Ada masalah: {error}</p>}
        {tab === 'calc' && <Calculator deal={deal} onChange={patch} />}
        {tab === 'qt' && (
          <Quotation deal={deal} status={qStatus} hasInvoice={!!invoice}
            onStatus={setQStatus} onIssue={issueInvoice} />
        )}
        {tab === 'inv' && <InvoiceView invoice={invoice} />}
        {tab === 'ship' && (
          <ShipmentView invoice={invoice} shipment={shipment} onAdvance={advanceShipment} />
        )}
      </main>
    </>
  )
}