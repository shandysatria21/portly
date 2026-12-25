begin;

alter table public.shipments add column if not exists departed_on date;
alter table public.invoice_dues add column if not exists accepted_on date;
alter table public.invoice_dues alter column due_on drop not null;

create unique index if not exists portly_invoices_deal_unique on public.invoices (deal_id);
create unique index if not exists portly_shipments_invoice_unique on public.shipments (invoice_id);

create or replace function public.issue_invoice_with_shipment(p_deal_id uuid, p_initial_date text)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  deal public.deals%rowtype;
  invoice public.invoices%rowtype;
  shipment public.shipments%rowtype;
  initial_shipment public.shipments%rowtype;
  subtotal numeric;
  fob numeric;
  cnf numeric;
  total numeric;
begin
  select * into deal from public.deals where id = p_deal_id for update;
  if not found then
    raise exception 'Quotation tidak ditemukan.';
  end if;

  select * into invoice from public.invoices where deal_id = deal.id;
  if not found then
    if deal.status is distinct from 2 then
      raise exception 'Setujui quotation sebelum menerbitkan invoice.';
    end if;
    if deal.fx is null or deal.fx <= 0 or deal.fx::text in ('NaN', 'Infinity', '-Infinity') then
      raise exception 'Isi kurs rupiah per USD dengan angka lebih besar dari nol.';
    end if;
    if nullif(btrim(deal.buyer), '') is null or nullif(btrim(deal.product), '') is null
      or nullif(btrim(deal.port), '') is null or deal.qty is null or deal.qty <= 0
      or deal.unit is null or deal.unit <= 0
      or deal.qty::text in ('NaN', 'Infinity', '-Infinity')
      or deal.unit::text in ('NaN', 'Infinity', '-Infinity') then
      raise exception 'Lengkapi buyer, produk, pelabuhan, jumlah, dan harga supplier.';
    end if;
    if deal.incoterm is null or deal.incoterm not in ('FOB', 'CNF', 'CIF') then
      raise exception 'Pilih Incoterm yang tersedia.';
    end if;

    if exists (
      select 1
      from unnest(array[deal.trucking::numeric, deal.packing::numeric, deal.handling::numeric,
        deal.docs::numeric, deal.margin::numeric, deal.duty::numeric]) as costs(value)
      where value is null or value < 0 or value::text in ('NaN', 'Infinity', '-Infinity')
    ) then
      raise exception 'Biaya, margin, dan bea keluar harus berupa angka nol atau lebih.';
    end if;
    if deal.incoterm <> 'FOB' and (
      deal.freight is null or deal.freight < 0 or deal.freight::text in ('NaN', 'Infinity', '-Infinity')
      or deal.containers is null or deal.containers <= 0
      or deal.containers::text in ('NaN', 'Infinity', '-Infinity')
      or deal.containers::numeric <> trunc(deal.containers::numeric)
    ) then
      raise exception 'Isi freight dan jumlah kontainer yang valid.';
    end if;
    subtotal := deal.qty::numeric * deal.unit + deal.trucking + deal.packing + deal.handling + deal.docs;
    fob := subtotal * (1 + deal.margin::numeric / 100) * (1 + deal.duty::numeric / 100) / deal.fx;
    cnf := fob + deal.freight::numeric * deal.containers;
    total := round(case deal.incoterm
      when 'FOB' then fob when 'CNF' then cnf else cnf * 1.0033 end, 2);
    if total is null or total <= 0 or total::text in ('NaN', 'Infinity', '-Infinity') then
      raise exception 'Total penawaran harus minimal USD 0,01.';
    end if;

    insert into public.invoices (deal_id, total_usd, buyer, port, product, qty, incoterm)
    values (deal.id, total, deal.buyer, deal.port, deal.product, deal.qty, deal.incoterm)
    returning * into invoice;
  end if;

  select * into shipment from public.shipments where invoice_id = invoice.id;
  if not found then
    -- Convert the initial timeline to the existing dates column type.
    initial_shipment := jsonb_populate_record(null::public.shipments,
      jsonb_build_object('dates', jsonb_build_array(p_initial_date)));
    insert into public.shipments (invoice_id, step, dates)
    values (invoice.id, 0, initial_shipment.dates)
    returning * into shipment;
  end if;

  return jsonb_build_object('invoice', to_jsonb(invoice), 'shipment', to_jsonb(shipment));
end;
$$;

revoke execute on function public.issue_invoice_with_shipment(uuid, text) from public, anon;
grant execute on function public.issue_invoice_with_shipment(uuid, text) to authenticated;

commit;
