import { useState } from 'react'
import type { FormEvent } from 'react'
import { supabase } from '../lib/supabase'

export default function NewPassword({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setMsg('')
    const { error } = await supabase.auth.updateUser({ password })
    if (error) {
      setMsg(error.message)
      setBusy(false)
    } else {
      onDone()
    }
  }

  return (
    <form className="card login" onSubmit={submit}>
      <h1>Atur password baru</h1>
      <p className="sub">Buat password baru untuk akun lo (minimal 8 karakter).</p>
      <label htmlFor="newpw">Password baru</label>
      <input id="newpw" type="password" required minLength={8} value={password}
        onChange={(e) => setPassword(e.target.value)} />
      {msg && <p className="sub" role="status">{msg}</p>}
      <div className="bar">
        <button className="btn pri" type="submit" disabled={busy}>Simpan password</button>
      </div>
    </form>
  )
}