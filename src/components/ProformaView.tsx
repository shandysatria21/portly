import { calcPrice } from '../lib/calc'
import { num, printAs, usd } from '../lib/format'
import type { Deal, Profile, QStatus } from '../types'
import DocMeta from './DocMeta'
import IconButton from './IconButton'
import Letterhead from './Letterhead'

interface Props {
  deal: Deal
  status: QStatus
  quoteNo: string
  date: string
  seller: Profile
}

export default function ProformaView({ deal, status, quoteNo, date, seller }: Props) {
  const r = calcPrice(deal)
  const piNo = quoteNo.replace(/^QT/, 'PI')
  const downPayment = r.total * 0.3
  const hasBank = seller.bankName || seller.bankAccountNo

  return (
    <div className="card doc">
      {status === 0 && (
        <p className="hint no-print">
          Quotation ini masih Draft, jadi angka di proforma masih bisa berubah. Tandai terkirim dulu
          kalau mau mengunci angkanya sebelum mencetak.
        </p>
      )}
      <Letterhead seller={seller} />
      <div className="dochead"><b>Proforma invoice</b></div>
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
        <div><span>Uang muka (30%)</span>{usd(downPayment)}</div>
        <div><span>Pelunasan (70%), sebelum pengiriman</span>{usd(r.total - downPayment)}</div>
      </div>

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
        Berlaku 14 hari. Proforma invoice ini adalah dasar pembayaran uang muka, bukan invoice final.
        Commercial invoice diterbitkan setelah pesanan disetujui.
      </p>
      <div className="bar">
        <IconButton icon="print" label="Cetak / simpan PDF" onClick={() => printAs(piNo)} />
      </div>
    </div>
  )
}