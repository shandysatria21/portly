import type { Profile } from '../types'

export default function Letterhead({ seller }: { seller: Profile }) {
  if (!seller.name && !seller.address) {
    return <p className="hint no-print">Isi menu Profil perusahaan supaya kop dokumen terisi.</p>
  }
  return (
    <div className="letterhead">
      <b>{seller.name}</b>
      {seller.address && <div className="pre">{seller.address}</div>}
      <div className="mut">{[seller.phone, seller.email].filter(Boolean).join(' · ')}</div>
      {seller.taxId && <div className="mut">NPWP {seller.taxId}</div>}
    </div>
  )
}