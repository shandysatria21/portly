import { supabase } from './supabase'

export interface Payment {
  id: string
  paidOn: string
  amount: number
  note: string
}

export async function loadPayments(dealId: string) {
  const inv = await supabase.from('invoices').select('id, issued_at').eq('deal_id', dealId).single()
  if (inv.error) throw inv.error
  const invoiceId = String(inv.data.id)
  const { data, error } = await supabase.from('payments')
    .select('id, paid_on, amount_usd, note').eq('invoice_id', invoiceId).order('paid_on')
  if (error) throw error
  const rows: Payment[] = (data ?? []).map((r) => ({
    id: String(r.id), paidOn: String(r.paid_on), amount: Number(r.amount_usd), note: String(r.note),
  }))
  return { invoiceId, issuedAt: String(inv.data.issued_at), rows }
}

export async function addPayment(invoiceId: string, p: Omit<Payment, 'id'>) {
  const { error } = await supabase.from('payments')
    .insert({ invoice_id: invoiceId, paid_on: p.paidOn, amount_usd: p.amount, note: p.note })
  if (error) throw error
}

export async function deletePayment(id: string) {
  const { data, error } = await supabase.from('payments').delete().eq('id', id).select('id')
  if (error) throw error
  if (!data || data.length === 0) throw new Error('Pembayaran tidak bisa dihapus')
}
