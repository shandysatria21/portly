import { Fragment, useState } from 'react'
import Dashboard from './components/Dashboard'
import DealList from './components/DealList'
import type { StatusFilter } from './components/DealList'
import Icon from './components/Icon'
import MasterPage from './components/MasterPage'
import ProfilePage from './components/ProfilePage'
import DealPage from './DealPage'
import type { DealTab } from './DealPage'
import {
  createDeal, deleteCustomer, deleteProduct, loadCustomers, loadProducts,
  saveCustomer, saveProduct,
} from './lib/api'
import { emptyDeal, sampleDeal } from './lib/defaults'
import { supabase } from './lib/supabase'

type Page = 'dashboard' | 'deals' | 'customers' | 'products' | 'profile'

const NAV: [Page, string, string][] = [
  ['dashboard', 'Ringkasan', 'dashboard'],
  ['deals', 'Deal', 'quote'],
  ['customers', 'Buyer', 'buyer'],
  ['products', 'Produk', 'product'],
  ['profile', 'Profil perusahaan', 'building'],
]

const DEAL_VIEWS: [StatusFilter, string][] = [
  ['all', 'Semua'],
  ['draft', 'Draft'],
  ['sent', 'Terkirim'],
  ['approved', 'Disetujui'],
  ['invoiced', 'Invoice'],
]

const TITLES: Record<Page, string> = {
  dashboard: 'Ringkasan ekspor',
  deals: 'Deal',
  customers: 'Buyer',
  products: 'Produk',
  profile: 'Profil perusahaan',
}

export default function Workspace({ email }: { email: string }) {
  const [page, setPage] = useState<Page>('dashboard')
  const [activeId, setActiveId] = useState<string | null>(null)
  const [initialTab, setInitialTab] = useState<DealTab>('calc')
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')
  const [view, setView] = useState<StatusFilter>('all')

  const open = (id: string, tab: DealTab = 'calc') => {
    setInitialTab(tab)
    setPage('deals')
    setActiveId(id)
  }

  const create = async (start = emptyDeal) => {
    setCreating(true)
    setError('')
    try {
      open(await createDeal(start))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setCreating(false)
    }
  }

  const go = (p: Page) => {
    setPage(p)
    if (p === 'deals') {
      setActiveId(null)
      setView('all')
    }
  }

  const show = (v: StatusFilter) => {
    setPage('deals')
    setActiveId(null)
    setView(v)
  }

  return (
    <div className="shell">
      <a className="skip-link" href="#workspace-main">Ke konten utama</a>
      <aside className="sidebar">
        <div className="brand">
          <div><b>Portly</b><small>Manajemen ekspor</small></div>
        </div>
        <nav className="side-nav" aria-label="Halaman Portly">
          {NAV.map(([id, label, icon]) => (
            <Fragment key={id}>
              <button className={page === id ? 'on' : ''} onClick={() => go(id)}
                type="button" title={label} aria-label={label} aria-current={page === id ? 'page' : undefined}>
                <Icon name={icon} />
                <span className="nav-lbl">{label}</span>
              </button>
              {id === 'deals' && page === 'deals' && (
                <div className="side-sub">
                  {DEAL_VIEWS.map(([v, name]) => (
                    <button type="button" key={v} className={!activeId && view === v ? 'on' : ''}
                      aria-pressed={!activeId && view === v} onClick={() => show(v)}>{name}</button>
                  ))}
                </div>
              )}
            </Fragment>
          ))}
        </nav>
        <div className="side-foot">
          <div className="avatar">{(email[0] ?? '?').toUpperCase()}</div>
          <div className="who" title={email}>{email}</div>
          <button className="icon-btn" aria-label="Keluar" title="Keluar"
            onClick={() => supabase.auth.signOut()}>
            <Icon name="logout" />
          </button>
        </div>
      </aside>

      <main className="panel" id="workspace-main" tabIndex={-1}>
        <header className="workspace-bar"><span>Operasional</span><b>{page === 'dashboard' ? 'Ringkasan' : TITLES[page]}</b></header>
        {!(page === 'deals' && activeId) && <div className="page-title">
          <div>
            <h1>{TITLES[page]}</h1>
            {page === 'dashboard' && <p className="sub">{new Date().toLocaleDateString('id-ID', {
              weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
            })}</p>}
          </div>
          {page === 'dashboard' && (
            <div className="grow">
              <button className="btn cta" onClick={() => create(sampleDeal)} disabled={creating}>
                <Icon name="copy" />Coba contoh
              </button>
              <button className="btn pri cta" onClick={() => create()} disabled={creating}>
                <Icon name="plus" />Deal baru
              </button>
            </div>
          )}
        </div>}
        {error && <p className="err" role="alert">Ada masalah: {error}</p>}

        {page === 'dashboard' && <Dashboard onOpen={open} onSeeAll={() => go('deals')} />}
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
          <DealPage key={activeId} dealId={activeId} initialTab={initialTab} onBack={() => setActiveId(null)}
            onOpen={open} onCreate={() => create()} />
        ) : (
          <DealList key={view} initialStatus={view} onOpen={open} onCreate={() => create()} creating={creating} />
        ))}
      </main>
    </div>
  )
}