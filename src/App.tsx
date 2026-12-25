import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import Login from './components/Login'
import Welcome from './components/Welcome'
import NewPassword from './components/NewPassword'
import { supabase } from './lib/supabase'
import Workspace from './Workspace'

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)
  const [recovering, setRecovering] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setReady(true)
    })
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s)
      if (event === 'PASSWORD_RECOVERY') setRecovering(true)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  if (!ready) return <main className="account-page"><p role="status">Memuat Portly...</p></main>
  if (!session || recovering) {
    return (
      <main className="account-page">
        <p className="account-brand">Portly</p>
        {session && recovering ? <NewPassword onDone={() => setRecovering(false)} /> : <Login />}
      </main>
    )
  }
  return (
    <>
      <Workspace key={session.user.id} email={session.user.email ?? ''} />
      <Welcome userId={session.user.id} />
    </>
  )
}