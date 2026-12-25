import { supabase } from './supabase'

export const DOC_KINDS = {
  coo: 'COO / SKA', bl: 'Bill of Lading', peb: 'PEB', npe: 'NPE', phyto: 'Phytosanitary',
  coa: 'CoA / sertifikat mutu', fumigation: 'Fumigasi', insurance: 'Polis asuransi', other: 'Lainnya',
}
export type DocKind = keyof typeof DOC_KINDS

export const ACCEPT = ['application/pdf', 'image/jpeg', 'image/png']
export const MAX_BYTES = 5 * 1024 * 1024

export interface DealDocument {
  id: string
  kind: DocKind
  docNo: string
  issuedOn: string
  expiresOn: string
  filePath: string
  fileName: string
  note: string
}

export type DocInput = Pick<DealDocument, 'kind' | 'docNo' | 'issuedOn' | 'expiresOn' | 'note'>

const bucket = () => supabase.storage.from('documents')

export async function loadDocuments(dealId: string): Promise<DealDocument[]> {
  const { data, error } = await supabase.from('deal_documents')
    .select('*').eq('deal_id', dealId).order('created_at')
  if (error) throw error
  return (data ?? []).map((r) => ({
    id: String(r.id), kind: r.kind as DocKind, docNo: String(r.doc_no),
    issuedOn: String(r.issued_on ?? ''), expiresOn: String(r.expires_on ?? ''),
    filePath: String(r.file_path), fileName: String(r.file_name), note: String(r.note),
  }))
}

export async function addDocument(dealId: string, input: DocInput, file: File) {
  const { data: u } = await supabase.auth.getUser()
  if (!u.user) throw new Error('Sesi habis, silakan masuk lagi')
  // Nama di storage dibuat acak; nama asli disimpan di tabel
  const ext = file.type === 'application/pdf' ? 'pdf' : file.type === 'image/png' ? 'png' : 'jpg'
  const path = `${u.user.id}/${dealId}/${crypto.randomUUID()}.${ext}`
  const up = await bucket().upload(path, file, { contentType: file.type })
  if (up.error) throw up.error
  const { error } = await supabase.from('deal_documents').insert({
    deal_id: dealId, kind: input.kind, doc_no: input.docNo.trim(),
    issued_on: input.issuedOn || null, expires_on: input.expiresOn || null,
    note: input.note.trim(), file_path: path, file_name: file.name,
  })
  if (error) {
    await bucket().remove([path]) // jangan tinggalkan file tanpa catatan
    throw error
  }
}

// Tautan unduh sementara, berlaku 60 detik
export async function documentUrl(d: DealDocument) {
  const { data, error } = await bucket().createSignedUrl(d.filePath, 60, { download: d.fileName })
  if (error) throw error
  return data.signedUrl
}

export async function deleteDocument(d: DealDocument) {
  const file = await bucket().remove([d.filePath])
  if (file.error) throw file.error
  const { error } = await supabase.from('deal_documents').delete().eq('id', d.id)
  if (error) throw error
}