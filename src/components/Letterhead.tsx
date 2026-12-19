import type { ReactNode } from 'react'
import type { Profile } from '../types'

interface Props {
  seller: Profile
  title: string
  no: string
  chip?: ReactNode
}

export default function Letterhead({ seller, title, no, chip }: Props) {
  const empty = !seller.name && !seller.address
  return (
    <>
      {empty && (
        <p className="hint no-print">Isi menu Profil perusahaan supaya kop dokumen terisi.</p>
      )}
      <div className="top">
        <div className="co">
          {seller.name && <b>{seller.name}</b>}
          {seller.address && <div className="pre">{seller.address}</div>}
          {(seller.phone || seller.email) && (
            <div>{[seller.phone, seller.email].filter(Boolean).join(' · ')}</div>
          )}
          {seller.taxId && <div>NPWP {seller.taxId}</div>}
        </div>
        <div className="ti">
          <b>{title}</b>
          <div>{no}</div>
          {chip}
        </div>
      </div>
    </>
  )
}