import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { emptyProfile, loadProfile, saveProfile } from '../lib/api'
import type { Profile } from '../types'
import IconButton from './IconButton'

type Field = { key: keyof Profile; label: string; area?: boolean; full?: boolean }

const GROUPS: { title: string; fields: Field[] }[] = [
  {
    title: 'Identitas perusahaan',
    fields: [
      { key: 'name', label: 'Nama perusahaan', full: true },
      { key: 'address', label: 'Alamat', area: true, full: true },
      { key: 'phone', label: 'Telepon' },
      { key: 'email', label: 'Email' },
      { key: 'taxId', label: 'NPWP' },
    ],
  },
  {
    title: 'Rekening bank untuk pembayaran',
    fields: [
      { key: 'bankName', label: 'Nama bank' },
      { key: 'bankSwift', label: 'Kode SWIFT' },
      { key: 'bankAccountName', label: 'Atas nama', full: true },
      { key: 'bankAccountNo', label: 'Nomor rekening', full: true },
    ],
  },
]

export default function ProfilePage() {
  const [p, setP] = useState<Profile | null>(null)
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let cancelled = false
    loadProfile()
      .then((r) => { if (!cancelled) setP(r) })
      .catch((e: Error) => { if (!cancelled) { setError(e.message); setP(emptyProfile) } })
    return () => { cancelled = true }
  }, [])

  if (!p) return <p className="empty">Memuat data...</p>

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!p) return
    setBusy(true)
    setMsg('')
    setError('')
    try {
      await saveProfile(p)
      setMsg('Tersimpan.')
    } catch (err) {
      setError((err as Error).message)
    }
    setBusy(false)
  }

  return (
    <form className="card doc" onSubmit={submit}>
      <h2>Profil perusahaan</h2>
      <p className="sub">Data ini akan dipakai sebagai kop quotation dan invoice.</p>
      {GROUPS.map((g) => (
        <section key={g.title}>
          <h3>{g.title}</h3>
          <div className="row">
            {g.fields.map((f) => (
              <div key={f.key} className={f.full ? 'full' : ''}>
                <label htmlFor={f.key}>{f.label}</label>
                {f.area ? (
                  <textarea id={f.key} value={p[f.key]}
                    onChange={(e) => setP({ ...p, [f.key]: e.target.value })} />
                ) : (
                  <input id={f.key} type="text" value={p[f.key]}
                    onChange={(e) => setP({ ...p, [f.key]: e.target.value })} />
                )}
              </div>
            ))}
          </div>
        </section>
      ))}
      {error && <p className="err" style={{ marginTop: 12 }}>Ada masalah: {error}</p>}
      {msg && <p className="sub" style={{ marginTop: 12 }}>{msg}</p>}
      <div className="bar">
        <IconButton icon="save" tone="pri" label="Simpan profil" type="submit" disabled={busy} />
      </div>
    </form>
  )
}