import { calcPrice } from '../lib/calc'
import { quoteError } from '../lib/quoteValidation'
import { num, printAs, usd } from '../lib/format'
import type { Deal, Profile, QStatus } from '../types'
import DocMeta from './DocMeta'
import IconButton from './IconButton'
import Letterhead from './Letterhead'
import { paymentLines } from '../lib/payment'

interface Props {
  deal: Deal
  status: QStatus
  quoteNo: string
  date: string
  seller: Profile
}

export default function ProformaView({ deal, status, quoteNo, date, seller }: Props) {
  const r = calcPrice(deal)
  const invalid = quoteError(deal)
  if (!r || invalid) return <p className="err">{invalid ?? 'Harga penawaran belum tersedia.'}</p>
  const terms = paymentLines(deal, r.total)
  const piNo = quoteNo.replace(/^QT/, 'PI')
  const hasBank = seller.bankName || seller.bankAccountNo

  return (
    <div className="card doc">
      {status === 0 && (
        <p className="hint no-print">
          Quotation ini masih Draft, jadi angka di proforma masih bisa berubah. Tandai terkirim dulu
          kalau mau mengunci angkanya sebelum mencetak.
        </p>
      )}
      <Letterhead seller={seller} title="PROFORMA INVOICE" no={piNo} />
      <DocMeta buyer={deal.buyer} port={deal.port} no={piNo} date={date} />
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>Deskripsi</th><th className="r">Jumlah</th>
              <th className="r">Harga/kg</th><th className="r">Total</th>
            </tr>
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
      </div>

      <h3>Ketentuan pembayaran</h3>
      <div className="meta">
        {terms.rows.map((x) => (
          <div key={x.label}><span>{x.label}</span>{x.value}</div>
        ))}
      </div>
      {terms.note && <p className="sub">{terms.note}</p>}

      {hasBank && (
        <>
          <h3>Pembayaran ke</h3>
          <div className="meta">
            <div><span>Bank</span>{seller.bankName}</div>
            <div><span>SWIFT</span>{seller.bankSwift || '-'}</div>
            <div><span>Atas nama</span>{seller.bankAccountName}</div>
            <div><span>Nomor rekening</span>{seller.bankAccountNo}</div>
          </div>
        </>
      )}

      <p className="sub" style={{ marginTop: 12 }}>
        Berlaku 14 hari. Proforma invoice ini bukan invoice final. Commercial invoice diterbitkan
        setelah pesanan disetujui.
      </p>
      <div className="bar">
        <IconButton icon="print" label="Cetak / simpan PDF" onClick={() => printAs(piNo)} />
      </div>
    </div>
  )
}