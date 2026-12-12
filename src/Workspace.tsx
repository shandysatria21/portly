import { useState } from 'react'
import DealList from './components/DealList'
import MasterPage from './components/MasterPage'
import ProfilePage from './components/ProfilePage'
import DealPage from './DealPage'
import {
  createDeal, deleteCustomer, deleteProduct, loadCustomers, loadProducts,
  saveCustomer, saveProduct,
} from './lib/api'
import { initialDeal } from './lib/defaults'
import { supabase } from './lib/supabase'

type Page = 'deals' | 'customers' | 'products' | 'profile'

const NAV: [Page, string][] = [
  ['deals', 'Quotation'],
  ['customers', 'Buyer'],
  ['products', 'Produk'],
  ['profile', 'Profil perusahaan'],
]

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

  const go = (p: Page) => {
    setPage(p)
    if (p === 'deals') setActiveId(null)
  }

  return (
    <>
      <header>
        <div className="logo">Portly</div>
        <nav>
          {NAV.map(([id, label]) => (
            <button key={id} className={page === id ? 'on' : ''} onClick={() => go(id)}>
              {label}
            </button>
          ))}
        </nav>
        <button className="btn spacer" onClick={() => supabase.auth.signOut()}>Keluar</button>
      </header>
      <main>
        {error && <p className="err">Ada masalah: {error}</p>}
        {page === 'profile' && <ProfilePage />}
        {page === 'customers' && (
          <MasterPage
            title="Buyer"
            hint="Daftar buyer yang bisa dipilih saat membuat quotation."
            fields={[
              { key: 'name', label: 'Nama buyer', full: true },
              { key: 'country', label: 'Negara' },
              { key: 'port', label: 'Pelabuhan tujuan' },
              { key: 'address', label: 'Alamat', type: 'area', full: true },
              { key: 'email', label: 'Email', full: true },
            ]}
            columns={['name', 'country', 'port', 'email']}
            load={loadCustomers}
            save={saveCustomer}
            remove={deleteCustomer}
          />
        )}
        {page === 'products' && (
          <MasterPage
            title="Produk"
            hint="Daftar produk dengan harga supplier, supaya tidak mengetik ulang."
            fields={[
              { key: 'name', label: 'Nama produk', full: true },
              { key: 'hsCode', label: 'Kode HS' },
              { key: 'unitPrice', label: 'Harga supplier (Rp/kg)', type: 'number' },
            ]}
            columns={['name', 'hsCode', 'unitPrice']}
            load={loadProducts}
            save={saveProduct}
            remove={deleteProduct}
          />
        )}
        {page === 'deals' && (activeId ? (
          <DealPage key={activeId} dealId={activeId} onBack={() => setActiveId(null)} onOpen={setActiveId} />
        ) : (
          <DealList onOpen={setActiveId} onCreate={create} creating={creating} />
        ))}
      </main>
    </>
  )
}