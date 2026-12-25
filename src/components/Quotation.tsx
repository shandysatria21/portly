import { calcPrice } from '../lib/calc'
import { quoteError } from '../lib/quoteValidation'
import { num, printAs, usd } from '../lib/format'
import type { Deal, Profile, QStatus } from '../types'
import DocMeta from './DocMeta'
import Letterhead from './Letterhead'
import IconButton from './IconButton'
import { paymentLines } from '../lib/payment'

const LABELS = ['Draft', 'Terkirim', 'Disetujui']

interface Props {
  deal: Deal
  status: QStatus
  hasInvoice: boolean
  busy: boolean
  quoteNo: string
  date: string
  seller: Profile
  onStatus: (s: 1 | 2) => void
  onIssue: () => void
}

export default function Quotation({
  deal, status, hasInvoice, busy, quoteNo, date, seller, onStatus, onIssue,
}: Props) {
  const r = calcPrice(deal)
  const invalid = quoteError(deal)
  if (!r || invalid) return <p className="err">{invalid ?? 'Harga penawaran belum tersedia.'}</p>
  const terms = paymentLines(deal, r.total)
  return (
    <div className="card doc">
      <Letterhead seller={seller} title="QUOTATION" no={quoteNo}
        chip={<span className={'chip' + (status === 2 ? ' ok' : '')}>{LABELS[status]}</span>} />
      <DocMeta buyer={deal.buyer} port={deal.port} no={quoteNo} date={date} />
      <table>
        <thead>
          <tr><th>Deskripsi</th><th className="r">Jumlah</th><th className="r">Harga/kg</th><th className="r">Total</th></tr>
        </thead>
        <tbody>
          <tr>
            <td>{deal.product} ({deal.incoterm} {deal.port.split(',')[0]})</td>
            <td className="r">{num(deal.qty)} kg</td>
            <td className="r">USD {num(r.perUnit, 3)}</td>
            <td className="r">{usd(r.total)}</td>
          </tr>
          <tr className="tot"><td colSpan={3}>Total</td><td className="r">{usd(r.total)}</td></tr>
        </tbody>
      </table>
            <h3>Ketentuan pembayaran</h3>
      <div className="meta">
        {terms.rows.map((x) => (
          <div key={x.label}><span>{x.label}</span>{x.value}</div>
        ))}
      </div>
      {terms.note && <p className="sub">{terms.note}</p>}
      <p className="sub">Penawaran berlaku 14 hari sejak tanggal terbit.</p>
        <div className="bar">
        <IconButton icon="print" label="Cetak / simpan PDF" onClick={() => printAs(quoteNo)} />
        <IconButton icon="send" label="Tandai terkirim" disabled={busy || status !== 0} onClick={() => onStatus(1)} />
        <IconButton icon="check" label="Buyer menyetujui" disabled={busy || status !== 1} onClick={() => onStatus(2)} />
        <IconButton icon="invoice" tone="pri" label="Terbitkan invoice"
          disabled={busy || status !== 2 || hasInvoice} onClick={onIssue} />
      </div>
    </div>
  )
}