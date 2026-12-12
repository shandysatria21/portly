import { num, printAs, usd } from '../lib/format'
import type { Invoice, Profile } from '../types'
import DocMeta from './DocMeta'
import Letterhead from './Letterhead'
import IconButton from './IconButton'

interface Props {
  invoice: Invoice | null
  fallbackSeller: Profile
}

export default function InvoiceView({ invoice, fallbackSeller }: Props) {
  if (!invoice) {
    return (
      <div className="card doc">
        <div className="empty">Belum ada invoice. Setujui quotation dulu, lalu pilih Terbitkan invoice.</div>
      </div>
    )
  }
  const i = invoice
  const seller = i.seller ?? fallbackSeller
  const hasBank = seller.bankName || seller.bankAccountNo
  return (
    <div className="card doc">
      <Letterhead seller={seller} />
      <div className="dochead"><b>Commercial invoice</b><span className="chip">Belum dibayar</span></div>
      <DocMeta buyer={i.buyer} port={i.port} no={i.no} date={i.date} />
      <table>
        <thead>
          <tr><th>Deskripsi</th><th className="r">Jumlah</th><th className="r">Total</th></tr>
        </thead>
        <tbody>
          <tr>
            <td>{i.product} ({i.incoterm})</td>
            <td className="r">{num(i.qty)} kg</td>
            <td className="r">{usd(i.total)}</td>
          </tr>
          <tr className="tot"><td colSpan={2}>Total jatuh tempo</td><td className="r">{usd(i.total)}</td></tr>
        </tbody>
      </table>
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
        Harga dikunci saat invoice terbit, jadi perubahan di kalkulator tidak memengaruhi dokumen ini.
      </p>
      <div className="bar">
        <IconButton icon="print" label="Cetak / simpan PDF" onClick={() => printAs(i.no)} />
      </div>
    </div>
  )
}