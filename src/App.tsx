import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import Login from './components/Login'
import { supabase } from './lib/supabase'
import Workspace from './Workspace'

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setReady(true)
    })
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (!ready) return null
  if (!session) return <main><Login /></main>
    return <Workspace key={session.user.id} email={session.user.email ?? ''} />
}