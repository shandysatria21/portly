import { useEffect, useState } from 'react'
import Calculator from './components/Calculator'
import DocumentsView from './components/DocumentsView'
import GuideCard from './components/GuideCard'
import IconButton from './components/IconButton'
import InvoiceView from './components/InvoiceView'
import PackingView from './components/PackingView'
import Payments from './components/Payments'
import ProformaView from './components/ProformaView'
import Quotation from './components/Quotation'
import ShipmentView from './components/ShipmentView'
import {
  changeQuoteStatus, createDeal, createInvoice, deleteDeal, emptyProfile, loadCustomers, loadDeal,
  loadProducts, loadProfile, saveChecklist, saveDraft, savePacking, saveShipment, saveShipmentDetails,
} from './lib/api'
import type { VersionInfo } from './lib/api'
import { quoteError } from './lib/quoteValidation'
import { blockingItems, buildChecklist } from './lib/shipmentChecklist'
import { today } from './lib/format'
import { todayIso } from './lib/dueDate'
import { nextStep } from './lib/nextStep'
import type {
  Customer, Deal, Invoice, PackingDetails, Product, Profile, QStatus, ShipDetails, Shipment,
} from './types'

const TABS = [
  ['calc', 'Kalkulator harga'],
  ['qt', 'Quotation'],
  ['pro', 'Proforma'],
  ['inv', 'Invoice'],
  ['pack', 'Packing list'],
  ['ship', 'Shipment'],
  ['docs', 'Dokumen'],
] as const
export type DealTab = (typeof TABS)[number][0]

const versionTag = (no: string) => {
  const m = no.match(/-R(\d+)$/)
  return m ? 'R' + m[1] : 'Asli'
}

interface Props {
  dealId: string
  initialTab: DealTab
  onBack: () => void
  onOpen: (id: string) => void
  onCreate: () => void
}

export default function DealPage({ dealId, initialTab, onBack, onOpen, onCreate }: Props) {
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [shipmentBusy, setShipmentBusy] = useState(false)
  const [error, setError] = useState('')
  const [tab, setTab] = useState<DealTab>(initialTab)
  const [quoteNo, setQuoteNo] = useState('')
  const [date, setDate] = useState('')
  const [deal, setDeal] = useState<Deal | null>(null)
  const [qStatus, setQStatus] = useState<QStatus>(0)
  const [invoice, setInvoice] = useState<Invoice | null>(null)
  const [paid, setPaid] = useState<{ dealId: string; cents: number } | null>(null)
  const [shipment, setShipment] = useState<Shipment | null>(null)
  const [shipmentId, setShipmentId] = useState<string | null>(null)
  const [profile, setProfile] = useState<Profile>(emptyProfile)
  const [dealSeller, setDealSeller] = useState<Profile | null>(null)
  const [customers, setCustomers] = useState<Customer[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [revisionOf, setRevisionOf] = useState<string | null>(null)
  const [versions, setVersions] = useState<VersionInfo[]>([])

  const locked = qStatus > 0
  const seller = dealSeller ?? profile

  useEffect(() => {
    let cancelled = false
    Promise.all([
      loadDeal(dealId),
      loadProfile().catch(() => emptyProfile),
      loadCustomers().catch(() => [] as Customer[]),
      loadProducts().catch(() => [] as Product[]),
    ])
      .then(([d, prof, cs, ps]) => {
        if (cancelled) return
        setQuoteNo(d.quoteNo)
        setDate(d.date)
        setDeal(d.deal)
        setQStatus(d.qStatus)
        setDealSeller(d.seller)
        setRevisionOf(d.revisionOf)
        setVersions(d.versions)
        setInvoice(d.invoice)
        setShipment(d.shipment)
        setShipmentId(d.shipmentId)
        setProfile(prof)
        setCustomers(cs)
        setProducts(ps)
      })
      .catch((e: Error) => { if (!cancelled) setError(e.message) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [dealId])

  // Simpan otomatis 0,6 detik setelah perubahan terakhir
  useEffect(() => {
    if (!deal || locked || busy) return
    const t = setTimeout(() => {
      saveDraft(dealId, deal).catch((e: Error) => setError(e.message))
    }, 600)
    return () => clearTimeout(t)
  }, [dealId, deal, locked, busy])

  const patch = (p: Partial<Deal>) => {
    if (locked || busy) return
    setDeal((d) => (d ? { ...d, ...p } : d))
  }

  // Simpan perubahan terakhir sebelum pindah halaman
  const flush = async () => {
    if (busy) return false
    if (!deal || locked) return true
    try {
      await saveDraft(dealId, deal)
      return true
    } catch (e) {
      setError((e as Error).message)
      return false
    }
  }

  const goBack = async () => {
    if (await flush()) onBack()
  }

  const newQuote = async () => {
    if (await flush()) onCreate()
  }

  const removeDraft = async () => {
    if (locked) return
    if (!window.confirm(`Hapus draft ${quoteNo}? Tindakan ini tidak bisa dibatalkan.`)) return
    try {
      await deleteDeal(dealId)
      onBack()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const makeRevision = async () => {
    if (!deal) return
    try {
      onOpen(await createDeal(deal, revisionOf ?? dealId))
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const changeStatus = async (status: 1 | 2) => {
    if (!deal || busy || qStatus !== status - 1) return
    const invalid = quoteError(deal)
    if (invalid) {
      setError(invalid)
      return
    }
    setBusy(true)
    setError('')
    try {
      await changeQuoteStatus(dealId, deal, status)
      setQStatus(status)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const issueInvoice = async () => {
    if (!deal || busy || (invoice && shipment)) return
    if (!invoice) {
      const invalid = quoteError(deal)
      if (invalid || qStatus !== 2) {
        setError(invalid ?? 'Setujui quotation sebelum menerbitkan invoice.')
        return
      }
    }
    setBusy(true)
    setError('')
    try {
      const result = await createInvoice(dealId)
      setInvoice(result.invoice)
      setShipment(result.shipment)
      setShipmentId(result.shipmentId)
      setTab('inv')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const advanceShipment = async () => {
    if (!invoice || !shipment || !shipmentId || shipmentBusy || shipment.step >= 6) return
    const next = shipment.step + 1
    if (blockingItems(buildChecklist(invoice, shipment), next).length > 0) return
    const dates = [...shipment.dates]
    dates[next] = today()
    const departedOn = next === 3 ? todayIso() : shipment.departedOn
    setShipmentBusy(true)
    setError('')
    try {
      await saveShipment(shipmentId, { ...shipment, step: next, dates, departedOn })
      setShipment((current) => current && { ...current, step: next, dates, departedOn })
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setShipmentBusy(false)
    }
  }

  // Centang checklist langsung tersimpan
  const toggleCheck = (id: string, checked: boolean) => {
    if (!shipment || !shipmentId) return
    const checklist = { ...shipment.checklist, [id]: checked }
    setShipment({ ...shipment, checklist })
    saveChecklist(shipmentId, checklist).catch((e: Error) => setError(e.message))
  }

  const saveDetails = async (d: ShipDetails) => {
    if (!shipmentId || !shipment) {
      throw new Error('Data shipment belum siap, muat ulang halaman')
    }
    await saveShipmentDetails(shipmentId, d)
    setShipment((s) => s && { ...s, details: d })
  }

  const savePack = async (p: PackingDetails) => {
    if (!shipmentId || !shipment) {
      throw new Error('Data shipment belum siap, muat ulang halaman')
    }
    await savePacking(shipmentId, p)
    setShipment((s) => s && { ...s, packing: p })
  }

  if (loading) return <p className="empty">Memuat data...</p>
  if (!deal) {
    return (
      <>
        <IconButton icon="back" label="Kembali ke daftar quotation" onClick={onBack} />
        <p className="err">Ada masalah: {error || 'Quotation tidak ditemukan'}</p>
      </>
    )
  }

  const guide = nextStep(deal, qStatus, invoice, shipment)

  return (
    <>
      <button type="button" className="link deal-back" onClick={goBack}>Kembali ke daftar deal</button>
      <div className="page-title deal-title">
        <div>
          <h1>{quoteNo}{deal.buyer ? ' · ' + deal.buyer : ''}</h1>
          {(deal.product || deal.port) && <p className="sub">{[deal.product, deal.port].filter(Boolean).join(' · ')}</p>}
        </div>
        <div className="grow deal-actions">
          <span className={'chip' + (qStatus === 2 ? ' ok' : '')}>
            {['Draft', 'Terkirim', 'Disetujui'][qStatus]}
          </span>
          <IconButton icon="plus" label="Quotation baru" onClick={newQuote} />
          {!locked && <IconButton icon="trash" tone="danger" label="Hapus draft" onClick={removeDraft} />}
        </div>
      </div>
      {versions.length > 1 && (
        <div className="versions">
          <span className="mut">Versi:</span>
          {versions.map((v) =>
            v.id === dealId ? (
              <span key={v.id} className="chip ok" title={v.quoteNo}>{versionTag(v.quoteNo)}</span>
            ) : (
              <button key={v.id} className="link" title={v.quoteNo} onClick={() => onOpen(v.id)}>
                {versionTag(v.quoteNo)}
              </button>
            ),
          )}
        </div>
      )}
      <nav className="subnav" aria-label="Bagian deal">
        {TABS.map(([id, label]) => (
          <button type="button" key={id} className={tab === id ? 'on' : ''} aria-pressed={tab === id} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </nav>
      {locked && (
        <div className="notice">
          <span>
            Quotation ini sudah {qStatus === 1 ? 'terkirim' : 'disetujui'}, jadi angkanya dikunci
            supaya sama dengan yang dilihat buyer. Untuk mengubah angka, buat revisi.
          </span>
          <IconButton icon="copy" label="Buat revisi" onClick={makeRevision} />
        </div>
      )}
      {error && <p className="err" role="alert">Ada masalah: {error}</p>}
      {invoice && !shipment && (
        <div className="notice">
          <span>Invoice sudah terbit. Buat shipment untuk melanjutkan.</span>
          <button type="button" disabled={busy} onClick={issueInvoice}>Buat shipment</button>
        </div>
      )}
      {tab === 'calc' && (
        <Calculator deal={deal} onChange={patch} locked={locked}
          customers={customers} products={products}
          status={qStatus} busy={busy} onSend={() => changeStatus(1)} />
      )}
      {tab === 'qt' && (
        <Quotation deal={deal} status={qStatus} hasInvoice={!!invoice} busy={busy}
          quoteNo={quoteNo} date={date} seller={seller}
          onStatus={changeStatus} onIssue={issueInvoice} />
      )}
      {tab === 'pro' && (
        <ProformaView deal={deal} status={qStatus} quoteNo={quoteNo} date={date} seller={seller} />
      )}
      {tab === 'inv' && <InvoiceView invoice={invoice} fallbackSeller={profile}
        paidCents={paid?.dealId === dealId ? paid.cents : null} />}
      {tab === 'inv' && invoice && <Payments dealId={dealId} total={invoice.total} onPaid={setPaid}
        method={deal.payMethod} days={deal.payDays} departedOn={shipment?.departedOn ?? null}
        advance={['advance', 'partial'].includes(deal.payMethod) ? deal.payAdvance : 30} />}
      {tab === 'ship' && (
        <ShipmentView invoice={invoice} shipment={shipment}
          advancing={shipmentBusy} onAdvance={advanceShipment} onToggleCheck={toggleCheck}
          onSaveDetails={saveDetails} />
      )}
      {tab === 'pack' && (
        <PackingView invoice={invoice} shipment={shipment}
          seller={invoice?.seller ?? profile} onSave={savePack} />
      )}
      {tab === 'docs' && <DocumentsView dealId={dealId} />}
      <GuideCard guide={guide} showGo={tab !== guide.tab} onGo={() => setTab(guide.tab)} />
    </>
  )
}