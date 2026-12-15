import { useState } from 'react'
import type { FormEvent } from 'react'
import { supabase } from '../lib/supabase'

type Mode = 'in' | 'up' | 'forgot'

const TITLES: Record<Mode, string> = {
  in: 'Masuk ke Portly',
  up: 'Buat akun Portly',
  forgot: 'Atur ulang password',
}

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mode, setMode] = useState<Mode>('in')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setMsg('')
    if (mode === 'forgot') {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin,
      })
      setMsg(
        error
          ? error.message
          : 'Jika email terdaftar, tautan untuk mengatur ulang password sudah dikirim.',
      )
    } else {
      const { data, error } =
        mode === 'in'
          ? await supabase.auth.signInWithPassword({ email, password })
          : await supabase.auth.signUp({ email, password })
      if (error) setMsg(error.message)
      else if (mode === 'up' && !data.session) setMsg('Cek email untuk konfirmasi, lalu masuk.')
    }
    setBusy(false)
  }

  const switchTo = (m: Mode) => {
    setMode(m)
    setMsg('')
  }

  return (
    <form className="card login" onSubmit={submit}>
      <h2>{TITLES[mode]}</h2>
      <p className="sub">
        {mode === 'forgot'
          ? 'Masukkan email akun lo, nanti dikirimi tautan untuk membuat password baru.'
          : 'Data quotation dan invoice lo tersimpan per akun.'}
      </p>
      <label htmlFor="email">Email</label>
      <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      {mode !== 'forgot' && (
        <>
          <label htmlFor="password" style={{ marginTop: 10 }}>Password</label>
          <input id="password" type="password" required minLength={8} value={password}
            onChange={(e) => setPassword(e.target.value)} />
        </>
      )}
      {msg && <p className="sub" style={{ marginTop: 10 }}>{msg}</p>}
      <div className="bar">
        <button className="btn pri" type="submit" disabled={busy}>
          {mode === 'in' ? 'Masuk' : mode === 'up' ? 'Daftar' : 'Kirim tautan'}
        </button>
        {mode === 'in' && (
          <>
            <button className="btn" type="button" onClick={() => switchTo('up')}>Belum punya akun</button>
            <button className="btn" type="button" onClick={() => switchTo('forgot')}>Lupa password</button>
          </>
        )}
        {mode === 'up' && (
          <button className="btn" type="button" onClick={() => switchTo('in')}>Sudah punya akun</button>
        )}
        {mode === 'forgot' && (
          <button className="btn" type="button" onClick={() => switchTo('in')}>Kembali masuk</button>
        )}
      </div>
    </form>
  )
}