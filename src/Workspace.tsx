import { useState } from 'react'
import DealList from './components/DealList'
import DealPage from './DealPage'
import { createDeal } from './lib/api'
import { initialDeal } from './lib/defaults'
import { supabase } from './lib/supabase'

export default function Workspace() {
  const [activeId, setActiveId] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')

  const create = async () => {
    setCreating(true)
    setError('')
    try {
      setActiveId(await createDeal(initialDeal))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setCreating(false)
    }
  }

  return (
    <>
      <header>
        <div className="logo">Portly</div>
        <button className="btn spacer" onClick={() => supabase.auth.signOut()}>Keluar</button>
      </header>
      <main>
        {error && <p className="err">Ada masalah: {error}</p>}
        {activeId ? (
          <DealPage key={activeId} dealId={activeId} onBack={() => setActiveId(null)} onOpen={setActiveId} />
        ) : (
          <DealList onOpen={setActiveId} onCreate={create} creating={creating} />
        )}
      </main>
    </>
  )
}