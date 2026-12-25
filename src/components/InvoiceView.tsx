import { num, printAs, usd } from '../lib/format'
import type { Invoice, Profile } from '../types'
import DocMeta from './DocMeta'
import Letterhead from './Letterhead'
import IconButton from './IconButton'

interface Props {
  invoice: Invoice | null
  fallbackSeller: Profile
  paidCents: number | null // null = data pembayaran belum termuat
}

export default function InvoiceView({ invoice, fallbackSeller, paidCents }: Props) {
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
  // Dihitung dalam sen supaya tidak meleset karena pembulatan
  const rest = paidCents === null ? null : Math.round(i.total * 100) - paidCents
  const status = rest === null ? '' : rest < 0 ? 'Lebih bayar' : rest === 0 ? 'Lunas'
    : paidCents === 0 ? 'Belum dibayar' : 'Dibayar sebagian'
  return (
    <div className="card doc">
      <Letterhead seller={seller} title="INVOICE" no={i.no}
        chip={status ? <span className={'chip' + (rest !== null && rest <= 0 ? ' ok' : '')}>{status}</span> : null} />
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
          <tr className="tot"><td colSpan={2}>Total tagihan</td><td className="r">{usd(i.total)}</td></tr>
          {rest !== null && !!paidCents && (
            <>
              <tr><td colSpan={2}>Sudah dibayar</td><td className="r">{usd(paidCents / 100)}</td></tr>
              <tr className="tot">
                <td colSpan={2}>{rest < 0 ? 'Kelebihan bayar' : 'Sisa tagihan'}</td>
                <td className="r">{usd(Math.abs(rest) / 100)}</td>
              </tr>
            </>
          )}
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