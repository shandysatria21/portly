import { useState } from 'react'
import { emptyPacking } from '../lib/defaults'
import { num, printAs } from '../lib/format'
import { BULK, PACK_TYPES, packCountFor } from '../lib/packing'
import { packingChecks } from '../lib/validate'
import type { Invoice, PackingDetails, Profile, Shipment } from '../types'
import { useAutoSave } from '../lib/useAutoSave'
import DocMeta from './DocMeta'
import IconButton from './IconButton'
import Letterhead from './Letterhead'

interface Props {
  invoice: Invoice | null
  shipment: Shipment | null
  seller: Profile
  onSave: (p: PackingDetails) => Promise<void>
}

const LABEL = { ok: 'Cocok', warn: 'Periksa', err: 'Salah' } as const

const fmt = (iso: string) =>
  iso
    ? new Date(iso + 'T00:00:00').toLocaleDateString('id-ID', {
        day: 'numeric', month: 'short', year: 'numeric',
      })
    : '-'

export default function PackingView({ invoice, shipment, seller, onSave }: Props) {
  const [p, setP] = useState<PackingDetails>(shipment?.packing ?? emptyPacking)
  const msg = useAutoSave(p, onSave)
  // "Lainnya": jenis kemasan diketik sendiri, termasuk data lama yang berupa teks bebas
  const [custom, setCustom] = useState(
    () => p.packType !== '' && p.packType !== BULK && !PACK_TYPES.includes(p.packType))

  if (!invoice || !shipment) {
    return (
      <div className="card doc">
        <div className="empty">{invoice
          ? 'Buat shipment untuk menyiapkan packing list.'
          : 'Packing list tersedia setelah invoice terbit.'}</div>
      </div>
    )
  }

  const plNo = invoice.no.replace('INV', 'PL')
  const d = shipment.details
  const net = p.netKg === '' ? invoice.qty : Number(p.netKg)
  const bulk = p.packType === BULK
  const kg = (n: number) => n.toLocaleString('id-ID', { maximumFractionDigits: 3 })
  const kemasan = bulk ? BULK
    : [p.packCount && kg(Number(p.packCount)), p.packType, p.unitKg && `@ ${kg(Number(p.unitKg))} kg`]
      .filter(Boolean).join(' ') || '-'
  const auto = bulk ? null : packCountFor(net, Number(p.unitKg))

  // Isi per kemasan atau berat total berubah: jumlah kemasan ikut dihitung ulang
  const change = (key: keyof PackingDetails, value: string) => {
    const next = { ...p, [key]: value }
    if (key === 'unitKg' || key === 'netKg') {
      const total = next.netKg === '' ? invoice.qty : Number(next.netKg)
      const r = packCountFor(total, Number(next.unitKg))
      next.packCount = r ? String(r.count) : ''
    }
    setP(next)
  }

  const pickType = (value: string) => {
    setCustom(value === 'other')
    if (value === BULK) setP({ ...p, packType: BULK, packCount: '', unitKg: '' })
    else setP({ ...p, packType: value === 'other' ? '' : value })
  }
  const checks = packingChecks(p, invoice.qty)

  const field = (key: keyof PackingDetails, label: string, type = 'text', hint = '', full = false) => (
    <div className={full ? 'full' : ''}>
      <label htmlFor={'pk-' + key}>{label}</label>
      <input id={'pk-' + key} type={type} value={p[key]}
        onChange={(e) => change(key, e.target.value)} />
      {hint && <p className="hint">{hint}</p>}
    </div>
  )

  return (
    <div className="card doc">
      <form className="no-print" onSubmit={(e) => e.preventDefault()}>
        <h3>Isi detail kemasan</h3>
        <div className="row">
          <div className="full">
            <label htmlFor="pk-type">Jenis kemasan</label>
            <select id="pk-type" value={custom ? 'other' : p.packType} onChange={(e) => pickType(e.target.value)}>
              <option value="">Pilih jenis kemasan</option>
              {PACK_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              <option value={BULK}>Curah (tanpa kemasan)</option>
              <option value="other">Lainnya</option>
            </select>
          </div>
          {custom && field('packType', 'Nama kemasan', 'text', '', true)}
          {!bulk && field('unitKg', 'Isi per kemasan (kg)', 'number',
            'Berat produk dalam satu box atau karung, tanpa kemasannya.')}
          {!bulk && field('packCount', 'Jumlah kemasan', 'number',
            auto
              ? `${kg(net)} kg ÷ ${kg(Number(p.unitKg))} kg = ${kg(auto.count)} kemasan` +
                (auto.lastKg ? `, kemasan terakhir berisi ${kg(auto.lastKg)} kg` : '')
              : 'Terisi otomatis setelah isi per kemasan diisi.')}
          {field('netKg', `Berat bersih total (kg), kosong = ${num(invoice.qty)}`, 'number',
            'Kosongkan kalau sama dengan invoice.')}
          {field('grossKg', 'Berat kotor total (kg)', 'number', 'Berat produk ditambah semua kemasan.')}
          {field('cbm', 'Volume (CBM)', 'number')}
          <div className="full">
            <label htmlFor="pk-marks">Shipping marks</label>
            <textarea id="pk-marks" value={p.marks}
              onChange={(e) => setP({ ...p, marks: e.target.value })} />
          </div>
        </div>

        <ul className="checks" aria-label="Hasil pemeriksaan packing">
          {checks.map((c) => (
            <li key={c.text} className={c.level}>
              <b>{LABEL[c.level]}</b>
              <span>{c.text}</span>
            </li>
          ))}
        </ul>

        <div className="bar">
          <IconButton icon="print" label="Cetak / simpan PDF" disabled={checks.some((check) => check.level === 'err')} onClick={() => printAs(plNo)} />
        </div>
        <p className="sub" role="status">{msg}</p>
        <hr className="sep" />
      </form>

      <Letterhead seller={seller} title="PACKING LIST" no={plNo} />
      <DocMeta buyer={invoice.buyer} port={invoice.port} no={plNo} date={invoice.date} />
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>Deskripsi</th><th>Kemasan</th>
              <th className="r">Berat bersih (kg)</th>
              <th className="r">Berat kotor (kg)</th>
              <th className="r">Volume (CBM)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{invoice.product}</td>
              <td>{kemasan}</td>
              <td className="r">{num(net, 2)}</td>
              <td className="r">{p.grossKg === '' ? '-' : num(Number(p.grossKg), 2)}</td>
              <td className="r">{p.cbm === '' ? '-' : num(Number(p.cbm), 3)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h3>Pengiriman</h3>
      <div className="meta">
        <div><span>Nomor kontainer</span>{d.containerNo || '-'}</div>
        <div><span>Nomor B/L</span>{d.blNo || '-'}</div>
        <div><span>Kapal</span>{d.vessel || '-'}</div>
        <div><span>ETD</span>{fmt(d.etd)}</div>
      </div>

      {p.marks && (
        <>
          <h3>Shipping marks</h3>
          <p className="pre" style={{ margin: 0 }}>{p.marks}</p>
        </>
      )}
    </div>
  )
}