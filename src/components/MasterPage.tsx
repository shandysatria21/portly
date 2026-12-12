import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import IconButton from './IconButton'

type Row = Record<string, string>

interface FieldDef {
  key: string
  label: string
  type?: 'text' | 'number' | 'area'
  full?: boolean
}

interface Props {
  title: string
  hint: string
  fields: FieldDef[]
  columns: string[]
  load: () => Promise<Row[]>
  save: (v: Row) => Promise<void>
  remove: (id: string) => Promise<void>
}

export default function MasterPage({ title, hint, fields, columns, load, save, remove }: Props) {
  const [rows, setRows] = useState<Row[] | null>(null)
  const [editing, setEditing] = useState<Row | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let cancelled = false
    load()
      .then((r) => { if (!cancelled) setRows(r) })
      .catch((e: Error) => { if (!cancelled) { setError(e.message); setRows([]) } })
    return () => { cancelled = true }
  }, [load, version])

  const blank = (): Row => ({ id: '', ...Object.fromEntries(fields.map((f) => [f.key, ''])) })
  const label = (k: string) => fields.find((f) => f.key === k)?.label ?? k

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!editing) return
    setBusy(true)
    setError('')
    try {
      await save(editing)
      setEditing(null)
      setVersion((v) => v + 1)
    } catch (err) {
      setError((err as Error).message)
    }
    setBusy(false)
  }

  async function del(r: Row) {
    if (!window.confirm(`Hapus "${r[columns[0]]}" dari daftar? Quotation yang sudah dibuat tidak terpengaruh.`)) return
    setError('')
    try {
      await remove(r.id)
      setVersion((v) => v + 1)
    } catch (err) {
      setError((err as Error).message)
    }
  }

  if (!rows) return <p className="empty">Memuat data...</p>

  return (
    <div className="card">
      <div className="head">
        <div>
          <h2>{title}</h2>
          <p className="sub" style={{ margin: 0 }}>{hint}</p>
        </div>
        {!editing && <IconButton icon="plus" tone="pri" label="Tambah" onClick={() => setEditing(blank())} />}
      </div>
      {error && <p className="err">Ada masalah: {error}</p>}

      {editing && (
        <form onSubmit={submit} style={{ marginBottom: 18 }}>
          <div className="row">
            {fields.map((f) => (
              <div key={f.key} className={f.full ? 'full' : ''}>
                <label htmlFor={'m-' + f.key}>{f.label}</label>
                {f.type === 'area' ? (
                  <textarea id={'m-' + f.key} value={editing[f.key]}
                    onChange={(e) => setEditing({ ...editing, [f.key]: e.target.value })} />
                ) : (
                  <input id={'m-' + f.key} type={f.type === 'number' ? 'number' : 'text'}
                    value={editing[f.key]}
                    onChange={(e) => setEditing({ ...editing, [f.key]: e.target.value })} />
                )}
              </div>
            ))}
          </div>
          <div className="bar">
            <IconButton icon="save" tone="pri" label="Simpan" type="submit" disabled={busy} />
            <IconButton icon="x" label="Batal" onClick={() => setEditing(null)} />
          </div>
        </form>
      )}

      {rows.length === 0 ? (
        <div className="empty">Belum ada data. Klik ikon plus untuk mulai.</div>
      ) : (
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {columns.map((c) => <th key={c}>{label(c)}</th>)}
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  {columns.map((c) => <td key={c}>{r[c]}</td>)}
                  <td>
                    <div className="actions">
                      <IconButton icon="edit" label="Ubah" onClick={() => setEditing({ ...blank(), ...r })} />
                      <IconButton icon="trash" tone="danger" label="Hapus" onClick={() => del(r)} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}