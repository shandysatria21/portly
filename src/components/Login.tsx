import { useState } from 'react'
import type { FormEvent } from 'react'
import { supabase } from '../lib/supabase'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mode, setMode] = useState<'in' | 'up'>('in')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setMsg('')
    const { data, error } =
      mode === 'in'
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password })
    if (error) setMsg(error.message)
    else if (mode === 'up' && !data.session) setMsg('Cek email untuk konfirmasi, lalu masuk.')
    setBusy(false)
  }

  return (
    <form className="card login" onSubmit={submit}>
      <h2>{mode === 'in' ? 'Masuk ke Portly' : 'Buat akun Portly'}</h2>
      <p className="sub">Data quotation dan invoice lo tersimpan per akun.</p>
      <label htmlFor="email">Email</label>
      <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      <label htmlFor="password" style={{ marginTop: 10 }}>Password</label>
      <input id="password" type="password" required minLength={8} value={password}
        onChange={(e) => setPassword(e.target.value)} />
      {msg && <p className="sub" style={{ marginTop: 10 }}>{msg}</p>}
      <div className="bar">
        <button className="btn pri" type="submit" disabled={busy}>
          {mode === 'in' ? 'Masuk' : 'Daftar'}
        </button>
        <button className="btn" type="button" onClick={() => setMode(mode === 'in' ? 'up' : 'in')}>
          {mode === 'in' ? 'Belum punya akun' : 'Sudah punya akun'}
        </button>
      </div>
    </form>
  )
}