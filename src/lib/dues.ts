import { supabase } from './supabase'

export interface DueDates {
  dueOn: string | null
  acceptedOn: string | null
}

export async function loadDue(invoiceId: string): Promise<DueDates> {
  const { data, error } = await supabase.from('invoice_dues')
    .select('due_on, accepted_on').eq('invoice_id', invoiceId).maybeSingle()
  if (error) throw error
  return { dueOn: data?.due_on ?? null, acceptedOn: data?.accepted_on ?? null }
}

export async function saveDue(invoiceId: string, dates: DueDates) {
  const { error } = await supabase.from('invoice_dues')
    .upsert({ invoice_id: invoiceId, due_on: dates.dueOn, accepted_on: dates.acceptedOn },
      { onConflict: 'invoice_id' })
  if (error) throw error
}

export interface Receivable extends DueDates {
  dealId: string
  departedOn: string | null
  restCents: number
}

export async function loadReceivables(): Promise<Receivable[]> {
  const [inv, pay, due, shipments] = await Promise.all([
    supabase.from('invoices').select('id, deal_id, total_usd'),
    supabase.from('payments').select('invoice_id, amount_usd'),
    supabase.from('invoice_dues').select('invoice_id, due_on, accepted_on'),
    supabase.from('shipments').select('invoice_id, departed_on'),
  ])
  if (inv.error) throw inv.error
  if (pay.error) throw pay.error
  if (due.error) throw due.error
  if (shipments.error) throw shipments.error
  const paid = new Map<string, number>()
  for (const p of pay.data ?? []) {
    const id = String(p.invoice_id)
    paid.set(id, (paid.get(id) ?? 0) + Math.round(Number(p.amount_usd) * 100))
  }
  const dues = new Map((due.data ?? []).map((d) => [String(d.invoice_id), d]))
  const departures = new Map((shipments.data ?? []).map((row) => [String(row.invoice_id), row.departed_on]))
  return (inv.data ?? []).map((i) => ({
    dealId: String(i.deal_id),
    departedOn: departures.get(String(i.id)) ?? null,
    dueOn: dues.get(String(i.id))?.due_on ?? null,
    acceptedOn: dues.get(String(i.id))?.accepted_on ?? null,
    restCents: Math.round(Number(i.total_usd) * 100) - (paid.get(String(i.id)) ?? 0),
  }))
}
