import { PAY_METHODS } from '../lib/payment'
import type { Deal, PayMethod } from '../types'

interface Props {
  deal: Deal
  onChange: (patch: Partial<Deal>) => void
  locked?: boolean
}

export default function PaymentCard({ deal, onChange, locked }: Props) {
  const m = PAY_METHODS.find((x) => x.id === deal.payMethod) ?? PAY_METHODS[0]
  const showPct = deal.payMethod === 'advance' || deal.payMethod === 'partial'
  const daysLabel =
    deal.payMethod === 'lc' ? 'Tenor L/C (hari, 0 = at sight)'
    : deal.payMethod === 'da' ? 'Jatuh tempo (hari setelah akseptasi)'
    : deal.payMethod === 'oa' ? 'Tempo kredit (hari setelah pengiriman)'
    : ''

  const pick = (id: PayMethod) =>
    onChange({
      payMethod: id,
      ...(id === 'advance' ? { payAdvance: 100 } : id === 'partial' ? { payAdvance: 30 } : {}),
    })

  return (
    <section className="card sec">
      <h2 className="sec-h">Pembayaran</h2>
      <div className="row">
        <div className="full">
          <label htmlFor="payMethod">Metode pembayaran</label>
          <select id="payMethod" disabled={locked} value={deal.payMethod}
            onChange={(e) => pick(e.target.value as PayMethod)}>
            {PAY_METHODS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
          </select>
        </div>
      </div>
      <p className="note">{m.hint} {m.risk}</p>
      <div className="row">
        {showPct && (
          <div>
            <label htmlFor="payAdvance">Uang muka</label>
            <div className="in">
              <input id="payAdvance" type="number" min={0} max={100} value={deal.payAdvance}
                disabled={locked} onFocus={(e) => e.target.select()}
                onChange={(e) =>
                  onChange({ payAdvance: Math.min(100, Math.max(0, Number(e.target.value) || 0)) })} />
              <span>%</span>
            </div>
          </div>
        )}
        {daysLabel && (
          <div>
            <label htmlFor="payDays">{daysLabel}</label>
            <div className="in">
              <input id="payDays" type="number" min={0} value={deal.payDays}
                disabled={locked} onFocus={(e) => e.target.select()}
                onChange={(e) =>
                  onChange({ payDays: Math.max(0, Math.round(Number(e.target.value) || 0)) })} />
              <span>hari</span>
            </div>
          </div>
        )}
        <div className="full">
          <label htmlFor="payNote">Catatan pembayaran (opsional)</label>
          <div className="in">
            <input id="payNote" type="text" value={deal.payNote} disabled={locked}
              placeholder="Misalnya nama bank penerbit L/C"
              onChange={(e) => onChange({ payNote: e.target.value })} />
          </div>
        </div>
      </div>
    </section>
  )
}