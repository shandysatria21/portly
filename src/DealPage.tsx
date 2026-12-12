import { useEffect, useState } from 'react'
import Calculator from './components/Calculator'
import InvoiceView from './components/InvoiceView'
import Quotation from './components/Quotation'
import ShipmentView from './components/ShipmentView'
import { createInvoice, loadDeal, saveDeal, saveShipment } from './lib/api'
import { today } from './lib/format'
import type { Deal, Invoice, QStatus, Shipment } from './types'

const TABS = [
  ['calc', 'Kalkulator harga'],
  ['qt', 'Quotation'],
  ['inv', 'Invoice'],
  ['ship', 'Shipment'],
] as const
type Tab = (typeof TABS)[number][0]

interface Props {
  dealId: string
  onBack: () => void
}

export default function DealPage({ dealId, onBack }: Props) {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tab, setTab] = useState<Tab>('calc')
  const [quoteNo, setQuoteNo] = useState('')
  const [date, setDate] = useState('')
  const [deal, setDeal] = useState<Deal | null>(null)
  const [qStatus, setQStatus] = useState<QStatus>(0)
  const [invoice, setInvoice] = useState<Invoice | null>(null)
  const [shipment, setShipment] = useState<Shipment | null>(null)
  const [shipmentId, setShipmentId] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    loadDeal(dealId)
      .then((d) => {
        if (cancelled) return
        setQuoteNo(d.quoteNo)
        setDate(d.date)
        setDeal(d.deal)
        setQStatus(d.qStatus)
        setInvoice(d.invoice)
        setShipment(d.shipment)
        setShipmentId(d.shipmentId)
      })
      .catch((e: Error) => { if (!cancelled) setError(e.message) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [dealId])

  // Simpan otomatis 0,6 detik setelah perubahan terakhir
  useEffect(() => {
    if (!deal) return
    const t = setTimeout(() => {
      saveDeal(dealId, deal, qStatus).catch((e: Error) => setError(e.message))
    }, 600)
    return () => clearTimeout(t)
  }, [dealId, deal, qStatus])

  const patch = (p: Partial<Deal>) => setDeal((d) => (d ? { ...d, ...p } : d))

  const goBack = async () => {
    if (deal) {
      try {
        await saveDeal(dealId, deal, qStatus)
      } catch (e) {
        setError((e as Error).message)
        return
      }
    }
    onBack()
  }

  const issueInvoice = async () => {
    if (!deal) return
    try {
      const r = await createInvoice(dealId, deal)
      setInvoice(r.invoice)
      setShipment({ step: 0, dates: [today()] })
      setShipmentId(r.shipmentId)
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
  if (!deal) {
    return (
      <>
        <button className="link" onClick={onBack}>← Semua quotation</button>
        <p className="err">Ada masalah: {error || 'Quotation tidak ditemukan'}</p>
      </>
    )
  }

  return (
    <>
      <div className="crumb">
        <button className="link" onClick={goBack}>← Semua quotation</button>
        <b>{quoteNo}</b>
      </div>
      <nav className="subnav">
        {TABS.map(([id, label]) => (
          <button key={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </nav>
      {error && <p className="err">Ada masalah: {error}</p>}
      {tab === 'calc' && <Calculator deal={deal} onChange={patch} />}
      {tab === 'qt' && (
        <Quotation deal={deal} status={qStatus} hasInvoice={!!invoice}
          quoteNo={quoteNo} date={date} onStatus={setQStatus} onIssue={issueInvoice} />
      )}
      {tab === 'inv' && <InvoiceView invoice={invoice} />}
      {tab === 'ship' && (
        <ShipmentView invoice={invoice} shipment={shipment} onAdvance={advanceShipment} />
      )}
    </>
  )
}