import { calcPrice } from '../lib/calc'
import { idr, num, usd } from '../lib/format'
import type { Customer, Deal, Product } from '../types'

interface Props {
  deal: Deal
  onChange: (patch: Partial<Deal>) => void
  locked?: boolean
  customers?: Customer[]
  products?: Product[]
}

type Field = { key: keyof Deal; label: string; type: 'text' | 'number' | 'select'; full?: boolean }

const GROUPS: { title: string; fields: Field[] }[] = [
  { title: 'Buyer', fields: [
    { key: 'buyer', label: 'Nama buyer', type: 'text', full: true },
    { key: 'port', label: 'Pelabuhan tujuan', type: 'text' },
    { key: 'incoterm', label: 'Incoterm', type: 'select' },
  ]},
  { title: 'Produk', fields: [
    { key: 'product', label: 'Nama produk', type: 'text', full: true },
    { key: 'qty', label: 'Jumlah (kg)', type: 'number' },
    { key: 'unit', label: 'Harga supplier (Rp/kg)', type: 'number' },
  ]},
  { title: 'Biaya dari gudang ke kapal (Rp)', fields: [
    { key: 'trucking', label: 'Trucking', type: 'number' },
    { key: 'packing', label: 'Packing', type: 'number' },
    { key: 'handling', label: 'Handling pelabuhan', type: 'number' },
    { key: 'docs', label: 'Dokumen dan karantina', type: 'number' },
  ]},
  { title: 'Margin dan kurs', fields: [
    { key: 'margin', label: 'Margin (%)', type: 'number' },
    { key: 'duty', label: 'Bea keluar (%)', type: 'number' },
    { key: 'fx', label: 'Kurs (Rp per USD)', type: 'number' },
    { key: 'freight', label: 'Ocean freight (USD/kontainer)', type: 'number' },
    { key: 'containers', label: 'Jumlah kontainer', type: 'number' },
  ]},
]

export default function Calculator({ deal, onChange, locked, customers = [], products = [] }: Props) {
  const r = calcPrice(deal)
  const fx = deal.fx || 1

  const segments = [
    { label: 'Biaya asal', value: (r.base + r.costs) / fx, color: 'var(--c1)' },
    { label: 'Margin dan bea', value: (r.margin + r.duty) / fx, color: 'var(--c2)' },
    ...(deal.incoterm !== 'FOB' ? [{ label: 'Freight', value: r.freight, color: 'var(--c3)' }] : []),
    ...(deal.incoterm === 'CIF' ? [{ label: 'Asuransi', value: r.insurance, color: 'var(--c4)' }] : []),
  ]

  return (
    <div className="grid">
      <div className="card">
        <h2>Komponen harga</h2>
        <p className="sub">Ubah angka, harga langsung dihitung ulang.</p>
        {GROUPS.map((g) => (
          <section key={g.title}>
            <h3>{g.title}</h3>
            {g.title === 'Buyer' && customers.length > 0 && (
              <select className="picker" aria-label="Pilih dari daftar buyer" disabled={locked} value=""
                onChange={(e) => {
                  const c = customers.find((x) => x.id === e.target.value)
                  if (c) onChange({ buyer: c.name, port: c.port || deal.port })
                }}>
                <option value="">Pilih dari daftar buyer...</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            )}
            {g.title === 'Produk' && products.length > 0 && (
              <select className="picker" aria-label="Pilih dari daftar produk" disabled={locked} value=""
                onChange={(e) => {
                  const p = products.find((x) => x.id === e.target.value)
                  if (p) onChange({ product: p.name, unit: Number(p.unitPrice) || deal.unit })
                }}>
                <option value="">Pilih dari daftar produk...</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            )}
            <div className="row">
              {g.fields.map((f) => (
                <div key={f.key} className={f.full ? 'full' : ''}>
                  <label htmlFor={f.key}>{f.label}</label>
                  {f.type === 'select' ? (
                    <select id={f.key} disabled={locked} value={deal.incoterm}
                      onChange={(e) => onChange({ incoterm: e.target.value as Deal['incoterm'] })}>
                      <option>FOB</option><option>CNF</option><option>CIF</option>
                    </select>
                  ) : (
                    <input id={f.key} type={f.type} value={deal[f.key] as string | number}
                      onFocus={(e) => e.target.select()}
                      disabled={locked}
                      onChange={(e) => onChange({
                        [f.key]: f.type === 'number' ? Number(e.target.value) || 0 : e.target.value,
                      } as Partial<Deal>)} />
                  )}
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>

      <div>
        <div className="price">
          <div>
            <small>Harga {deal.incoterm} total</small>
            <div className="big">{usd(r.total)}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <small>Per kg</small>
            <div style={{ fontSize: 20, fontWeight: 600 }}>USD {num(r.perUnit, 3)}</div>
          </div>
        </div>

        <div className="card" style={{ marginTop: 14 }}>
          <h2>Tangga harga</h2>
          <p className="sub">Dari biaya produksi sampai harga yang dibayar buyer.</p>
          <div className="ladder">
            {segments.map((s) => (
              <div key={s.label} style={{ flexGrow: Math.max(s.value, 1), background: s.color }}>
                {s.value / r.total > 0.12 ? s.label : ''}
              </div>
            ))}
          </div>
          <div className="leg">
            {segments.map((s) => (
              <span key={s.label}><i style={{ background: s.color }} />{s.label} {usd(s.value)}</span>
            ))}
          </div>

          <h3>Rincian</h3>
          <table>
            <tbody>
              <tr><td>Harga supplier</td><td className="r">{idr(r.base)}</td></tr>
              <tr><td>Biaya asal</td><td className="r">{idr(r.costs)}</td></tr>
              <tr><td>Margin ({deal.margin}%)</td><td className="r">{idr(r.margin)}</td></tr>
              <tr><td>Bea keluar</td><td className="r">{idr(r.duty)}</td></tr>
              <tr className="tot"><td>FOB</td><td className="r">{usd(r.fob)}</td></tr>
              {deal.incoterm !== 'FOB' && (<>
                <tr><td>Ocean freight</td><td className="r">{usd(r.freight)}</td></tr>
                <tr className="tot"><td>CNF</td><td className="r">{usd(r.cnf)}</td></tr>
              </>)}
              {deal.incoterm === 'CIF' && (<>
                <tr><td>Asuransi</td><td className="r">{usd(r.insurance)}</td></tr>
                <tr className="tot"><td>CIF</td><td className="r">{usd(r.cif)}</td></tr>
              </>)}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}