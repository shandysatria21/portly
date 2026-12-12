import { num, printAs, usd } from '../lib/format'
import type { Invoice } from '../types'
import DocMeta from './DocMeta'

export default function InvoiceView({ invoice }: { invoice: Invoice | null }) {
  if (!invoice) {
    return (
      <div className="card doc">
        <div className="empty">Belum ada invoice. Setujui quotation dulu, lalu pilih Terbitkan invoice.</div>
      </div>
    )
  }
  const i = invoice
  return (
    <div className="card doc">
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
      <p className="sub" style={{ marginTop: 12 }}>
        Harga dikunci saat invoice terbit, jadi perubahan di kalkulator tidak memengaruhi dokumen ini.
      </p>
      <div className="bar">
        <button className="btn" onClick={() => printAs(i.no)}>Cetak / simpan PDF</button>
      </div>
    </div>
  )
}