import { useState } from 'react'
import DealList from './components/DealList'
import ProfilePage from './components/ProfilePage'
import DealPage from './DealPage'
import { createDeal } from './lib/api'
import { initialDeal } from './lib/defaults'
import { supabase } from './lib/supabase'

type Page = 'deals' | 'profile'

export default function Workspace() {
  const [page, setPage] = useState<Page>('deals')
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

  const openDeals = () => {
    setPage('deals')
    setActiveId(null)
  }

  return (
    <>
      <header>
        <div className="logo">Portly</div>
        <nav>
          <button className={page === 'deals' ? 'on' : ''} onClick={openDeals}>Quotation</button>
          <button className={page === 'profile' ? 'on' : ''} onClick={() => setPage('profile')}>
            Profil perusahaan
          </button>
        </nav>
        <button className="btn spacer" onClick={() => supabase.auth.signOut()}>Keluar</button>
      </header>
      <main>
        {error && <p className="err">Ada masalah: {error}</p>}
        {page === 'profile' ? (
          <ProfilePage />
        ) : activeId ? (
          <DealPage key={activeId} dealId={activeId} onBack={() => setActiveId(null)} onOpen={setActiveId} />
        ) : (
          <DealList onOpen={setActiveId} onCreate={create} creating={creating} />
        )}
      </main>
    </>
  )
}