import { calcPrice, FX_ERROR } from '../lib/calc'
import { quoteError } from '../lib/quoteValidation'
import { idr, num, usd } from '../lib/format'
import type { Customer, Deal, Product, QStatus } from '../types'
import IconButton from './IconButton'
import PaymentCard from './PaymentCard'

interface Props {
  deal: Deal
  onChange: (patch: Partial<Deal>) => void
  locked?: boolean
  customers?: Customer[]
  products?: Product[]
  status?: QStatus
  onSend?: () => void
  busy?: boolean
}

type Field = {
  key: keyof Deal
  label: string
  type: 'text' | 'number'
  full?: boolean
  pre?: string
  suf?: string
}

const GROUPS: { title: string; fields: Field[] }[] = [
  { title: 'Buyer dan tujuan', fields: [
    { key: 'buyer', label: 'Nama buyer', type: 'text', full: true },
    { key: 'port', label: 'Pelabuhan tujuan', type: 'text' },
  ]},
  { title: 'Produk', fields: [
    { key: 'product', label: 'Nama produk', type: 'text', full: true },
    { key: 'qty', label: 'Jumlah', type: 'number', suf: 'kg' },
    { key: 'unit', label: 'Harga supplier', type: 'number', pre: 'Rp', suf: '/kg' },
  ]},
  { title: 'Biaya dari gudang ke kapal', fields: [
    { key: 'trucking', label: 'Trucking', type: 'number', pre: 'Rp' },
    { key: 'packing', label: 'Packing', type: 'number', pre: 'Rp' },
    { key: 'handling', label: 'Handling pelabuhan', type: 'number', pre: 'Rp' },
    { key: 'docs', label: 'Dokumen dan karantina', type: 'number', pre: 'Rp' },
  ]},
  { title: 'Margin, kurs, dan freight', fields: [
    { key: 'margin', label: 'Margin', type: 'number', suf: '%' },
    { key: 'duty', label: 'Bea keluar', type: 'number', suf: '%' },
    { key: 'fx', label: 'Kurs', type: 'number', pre: 'Rp', suf: '/USD' },
    { key: 'freight', label: 'Ocean freight', type: 'number', pre: 'USD', suf: '/kontainer' },
    { key: 'containers', label: 'Jumlah kontainer', type: 'number' },
  ]},
]

const INCOTERMS = ['FOB', 'CNF', 'CIF'] as const

export default function Calculator({
  deal, onChange, locked, customers = [], products = [], status, onSend, busy,
}: Props) {
  const r = calcPrice(deal)
  const invalid = quoteError(deal)

  const segments = r ? [
    { label: 'Biaya asal', value: (r.base + r.costs) / deal.fx, color: 'var(--s-draft)' },
    { label: 'Margin dan bea', value: (r.margin + r.duty) / deal.fx, color: 'var(--s-sent)' },
    ...(deal.incoterm !== 'FOB' ? [{ label: 'Freight', value: r.freight, color: 'var(--s-inv)' }] : []),
    ...(deal.incoterm === 'CIF' ? [{ label: 'Asuransi', value: r.insurance, color: 'var(--s-appr)' }] : []),
  ] : []

  return (
    <div className="grid">
      <div>
        {GROUPS.map((g) => (
          <section key={g.title} className="card sec">
            <h2 className="sec-h">{g.title}</h2>
            {g.title === 'Buyer dan tujuan' && customers.length > 0 && (
              <select className="picker" aria-label="Pilih dari daftar buyer" disabled={locked || busy} value=""
                onChange={(e) => {
                  const c = customers.find((x) => x.id === e.target.value)
                  if (c) onChange({ buyer: c.name, port: c.port || deal.port })
                }}>
                <option value="">Pilih dari daftar buyer...</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            )}
            {g.title === 'Produk' && products.length > 0 && (
              <select className="picker" aria-label="Pilih dari daftar produk" disabled={locked || busy} value=""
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
                  <div className="in">
                    {f.pre && <span>{f.pre}</span>}
                    <input id={f.key} type={f.type} value={deal[f.key] as string | number}
                      onFocus={(e) => e.target.select()}
                      disabled={locked || busy}
                      onChange={(e) => onChange({
                        [f.key]: f.type === 'number' ? Number(e.target.value) || 0 : e.target.value,
                      } as Partial<Deal>)} />
                    {f.suf && <span>{f.suf}</span>}
                  </div>
                </div>
              ))}
              {g.title === 'Buyer dan tujuan' && (
                <div>
                  <label>Incoterm</label>
                  <div className="seg" role="group" aria-label="Incoterm">
                    {INCOTERMS.map((t) => (
                      <button key={t} type="button" className={deal.incoterm === t ? 'on' : ''}
                        aria-pressed={deal.incoterm === t} disabled={locked || busy}
                        onClick={() => onChange({ incoterm: t })}>
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        ))}
          <PaymentCard deal={deal} onChange={onChange} locked={locked} />
      </div>

      <aside className="pr">
        {r ? <>
          <small>Harga {deal.incoterm} total</small>
          <div className="big">{usd(r.total)}</div>
          <div className="pk">USD {num(r.perUnit, 3)} per kg, {num(deal.qty)} kg</div>
          <div className="cbar" role="img"
            aria-label={segments.map((s) => `${s.label} ${usd(s.value)}`).join(', ')}>
            {segments.map((s) => (
              <span key={s.label} style={{ flexGrow: Math.max(s.value, 1), background: s.color }} />
            ))}
          </div>
          <div className="cleg">
            {segments.map((s) => (
              <span key={s.label}><i style={{ background: s.color }} />{s.label}</span>
            ))}
          </div>
          <table>
            <thead>
              <tr><th scope="col" style={{ width: '55%' }}>Komponen</th><th scope="col">Nilai</th></tr>
            </thead>
            <tbody>
              <tr><td>Harga supplier</td><td>{idr(r.base)}</td></tr>
              <tr><td>Biaya asal</td><td>{idr(r.costs)}</td></tr>
              <tr><td>Margin ({deal.margin}%)</td><td>{idr(r.margin)}</td></tr>
              <tr><td>Bea keluar</td><td>{idr(r.duty)}</td></tr>
              <tr><td><b>FOB</b></td><td><b>{usd(r.fob)}</b></td></tr>
              {deal.incoterm !== 'FOB' && (
                <>
                  <tr><td>Ocean freight</td><td>{usd(r.freight)}</td></tr>
                  <tr><td><b>CNF</b></td><td><b>{usd(r.cnf)}</b></td></tr>
                </>
              )}
              {deal.incoterm === 'CIF' && (
                <>
                  <tr><td>Asuransi</td><td>{usd(r.insurance)}</td></tr>
                  <tr><td><b>CIF</b></td><td><b>{usd(r.cif)}</b></td></tr>
                </>
              )}
            </tbody>
          </table>
        </> : <p className="err">{invalid ?? FX_ERROR}</p>}
        {onSend && status === 0 && (
          <div className="cta-row">
            {r && invalid && <p className="hint">{invalid}</p>}
            <IconButton icon="send" tone="pri" label="Tandai terkirim" disabled={busy || !!invalid} onClick={onSend} />
          </div>
        )}
      </aside>
    </div>
  )
}