import type { Incoterm, PriceInput } from './lib/calc'

export type Deal = PriceInput & {
  buyer: string
  port: string
  product: string
  payMethod: PayMethod
  payAdvance: number
  payDays: number
  payNote: string
}

export type QStatus = 0 | 1 | 2 // Draft, Terkirim, Disetujui

export interface Invoice {
  no: string
  date: string
  total: number
  buyer: string
  port: string
  product: string
  qty: number
  incoterm: Incoterm
  seller: Profile | null
}

export interface Shipment {
  step: number // indeks tahap saat ini
  departedOn: string | null
  dates: string[] // tanggal tiap tahap yang sudah dicapai
  details: ShipDetails
  packing: PackingDetails
  checklist: ChecklistState // centang manual
}

export type ChecklistState = Record<string, boolean>

export interface Profile {
  name: string
  address: string
  phone: string
  email: string
  taxId: string
  bankName: string
  bankAccountName: string
  bankAccountNo: string
  bankSwift: string
}

export type Customer = {
  id: string
  name: string
  country: string
  port: string
  address: string
  email: string
}

export type Product = {
  id: string
  name: string
  hsCode: string
  unitPrice: string
}

export interface ShipDetails {
  blNo: string
  containerNo: string
  vessel: string
  etd: string
  eta: string
}

export interface PackingDetails {
  packType: string
  packCount: string
  netKg: string
  grossKg: string
  cbm: string
  marks: string
  unitKg: string
}

export interface MonthPoint {
  label: string
  a: number
  b: number
}

export type PayMethod = 'advance' | 'lc' | 'dp' | 'da' | 'oa' | 'partial'