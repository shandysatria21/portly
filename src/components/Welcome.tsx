import { useEffect, useRef } from 'react'
import Icon from './Icon'
import '../guide.css'

// Muncul sekali per akun di browser ini
export default function Welcome({ userId }: { userId: string }) {
  const ref = useRef<HTMLDialogElement>(null)
  const key = 'portly-welcome-' + userId

  useEffect(() => {
    let seen = false
    try { seen = localStorage.getItem(key) === '1' } catch { /* anggap belum */ }
    if (!seen && !ref.current?.open) ref.current?.showModal()
  }, [key])

  const done = () => {
    try { localStorage.setItem(key, '1') } catch { /* tidak wajib tersimpan */ }
  }

  return (
    <dialog ref={ref} className="welcome" onClose={done} aria-labelledby="welcome-title">
      <h2 id="welcome-title">Selamat datang di Portly</h2>
      <p>Alur ekspor pertamamu:</p>
      <ol>
        <li>Hitung harga</li>
        <li>Kirim quotation ke buyer</li>
        <li>Terbitkan proforma atau invoice</li>
        <li>Siapkan packing list dan shipment</li>
      </ol>
      <button className="btn pri" onClick={() => ref.current?.close()}>
        <Icon name="check" />Mulai
      </button>
    </dialog>
  )
}
