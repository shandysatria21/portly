import { supabase } from './supabase'
import type { PayMethod } from '../types'

const localIso = (d: Date) => d.toLocaleDateString('sv-SE')

// Perkiraan jatuh tempo: tanggal invoice, ditambah tempo untuk L/C, D/A, dan open account
export function defaultDue(issuedAt: string, method: PayMethod, days: number) {
  const d = new Date(issuedAt)
  if (['lc', 'da', 'oa'].includes(method)) d.setDate(d.getDate() + days)
  return localIso(d)
}

export async function loadDue(invoiceId: string): Promise<string | null> {
  const { data, error } = await supabase.from('invoice_dues')
    .select('due_on').eq('invoice_id', invoiceId).maybeSingle()
  if (error) throw error
  return data ? String(data.due_on) : null
}

export async function saveDue(invoiceId: string, dueOn: string) {
  const { error } = await supabase.from('invoice_dues')
    .upsert({ invoice_id: invoiceId, due_on: dueOn }, { onConflict: 'invoice_id' })
  if (error) throw error
}

export interface Receivable {
  dealId: string
  issuedAt: string
  dueOn: string | null
  restCents: number
}

export async function loadReceivables(): Promise<Receivable[]> {
  const [inv, pay, due] = await Promise.all([
    supabase.from('invoices').select('id, deal_id, total_usd, issued_at'),
    supabase.from('payments').select('invoice_id, amount_usd'),
    supabase.from('invoice_dues').select('invoice_id, due_on'),
  ])
  if (inv.error) throw inv.error
  if (pay.error) throw pay.error
  if (due.error) throw due.error
  const paid = new Map<string, number>()
  for (const p of pay.data ?? []) {
    const id = String(p.invoice_id)
    paid.set(id, (paid.get(id) ?? 0) + Math.round(Number(p.amount_usd) * 100))
  }
  const dues = new Map((due.data ?? []).map((d) => [String(d.invoice_id), String(d.due_on)]))
  return (inv.data ?? []).map((i) => ({
    dealId: String(i.deal_id),
    issuedAt: String(i.issued_at),
    dueOn: dues.get(String(i.id)) ?? null,
    restCents: Math.round(Number(i.total_usd) * 100) - (paid.get(String(i.id)) ?? 0),
  }))
}
