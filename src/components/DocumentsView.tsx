import { useEffect, useRef, useState } from 'react'
import {
  ACCEPT, DOC_KINDS, MAX_BYTES, addDocument, deleteDocument, documentUrl, loadDocuments,
} from '../lib/documents'
import type { DealDocument, DocInput, DocKind } from '../lib/documents'
import IconButton from './IconButton'

const empty: DocInput = { kind: 'coo', docNo: '', issuedOn: '', expiresOn: '', note: '' }

export default function DocumentsView({ dealId }: { dealId: string }) {
  const [rows, setRows] = useState<DealDocument[] | null>(null)
  const [version, setVersion] = useState(0)
  const [form, setForm] = useState<DocInput>(empty)
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const picker = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let cancelled = false
    loadDocuments(dealId)
      .then((r) => { if (!cancelled) setRows(r) })
      .catch((e: Error) => { if (!cancelled) setError(e.message) })
    return () => { cancelled = true }
  }, [dealId, version])

  const set = (p: Partial<DocInput>) => setForm((f) => ({ ...f, ...p }))

  const run = async (job: () => Promise<void>) => {
    setBusy(true)
    setError('')
    try {
      await job()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const pick = (f: File | null) => {
    const bad = !f ? ''
      : !ACCEPT.includes(f.type) ? 'File harus PDF, JPG, atau PNG'
      : f.size > MAX_BYTES ? 'Ukuran file maksimal 5 MB'
      : ''
    setError(bad)
    setFile(bad ? null : f)
    if (bad && picker.current) picker.current.value = ''
  }

  const upload = () => run(async () => {
    if (!file) return
    await addDocument(dealId, form, file)
    setForm(empty)
    setFile(null)
    if (picker.current) picker.current.value = ''
    setVersion((v) => v + 1)
  })

  const download = (d: DealDocument) => run(async () => {
    window.location.assign(await documentUrl(d))
  })

  const remove = (d: DealDocument) => {
    if (!window.confirm(`Hapus ${d.fileName}? File tidak bisa dikembalikan.`)) return
    void run(async () => {
      await deleteDocument(d)
      setVersion((v) => v + 1)
    })
  }

  const today = new Date().toLocaleDateString('sv-SE')

  return (
    <div className="card" style={{ maxWidth: 780, margin: '0 auto' }}>
      <div className="head"><h2>Dokumen</h2></div>
      {error && <p className="err">Ada masalah: {error}</p>}

      <div className="filters">
        <div className="f">
          <label htmlFor="doc-kind">Jenis</label>
          <select id="doc-kind" value={form.kind} onChange={(e) => set({ kind: e.target.value as DocKind })}>
            {Object.entries(DOC_KINDS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </div>
        <div className="f">
          <label htmlFor="doc-no">Nomor</label>
          <input id="doc-no" value={form.docNo} onChange={(e) => set({ docNo: e.target.value })} />
        </div>
        <div className="f">
          <label htmlFor="doc-issued">Tanggal terbit</label>
          <input id="doc-issued" type="date" value={form.issuedOn}
            onChange={(e) => set({ issuedOn: e.target.value })} />
        </div>
        <div className="f">
          <label htmlFor="doc-exp">Berlaku sampai</label>
          <input id="doc-exp" type="date" value={form.expiresOn}
            onChange={(e) => set({ expiresOn: e.target.value })} />
        </div>
        <div className="f grow2">
          <label htmlFor="doc-note">Catatan</label>
          <input id="doc-note" value={form.note} onChange={(e) => set({ note: e.target.value })} />
        </div>
        <div className="f grow2">
          <label htmlFor="doc-file">File (PDF, JPG, PNG, maks. 5 MB)</label>
          <input id="doc-file" ref={picker} type="file" accept={ACCEPT.join(',')}
            onChange={(e) => pick(e.target.files?.[0] ?? null)} />
        </div>
        <IconButton icon="plus" tone="pri" label="Unggah dokumen" onClick={upload}
          disabled={busy || !file} />
      </div>

      {!rows && !error && <p className="empty">Memuat data...</p>}
      {rows?.length === 0 && <div className="empty">Belum ada dokumen.</div>}
      {rows && rows.length > 0 && (
        <div className="scroll">
          <table>
            <thead>
              <tr><th>Jenis</th><th>Nomor</th><th>File</th><th>Terbit</th><th>Berlaku sampai</th><th /></tr>
            </thead>
            <tbody>
              {rows.map((d) => (
                <tr key={d.id}>
                  <td>{DOC_KINDS[d.kind]}</td>
                  <td>{d.docNo || '-'}</td>
                  <td>{d.fileName}{d.note && <div className="mut">{d.note}</div>}</td>
                  <td>{d.issuedOn || '-'}</td>
                  <td>
                    {d.expiresOn || '-'}
                    {d.expiresOn && d.expiresOn < today && <span className="chip">Kedaluwarsa</span>}
                  </td>
                  <td>
                    <div className="actions">
                      <IconButton icon="download" label="Unduh" onClick={() => download(d)} disabled={busy} />
                      <IconButton icon="trash" tone="danger" label="Hapus dokumen"
                        onClick={() => remove(d)} disabled={busy} />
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