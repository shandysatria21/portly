import type { Deal, PackingDetails, ShipDetails } from '../types'

export const initialDeal: Deal = {
  buyer: 'Tokyo Foods Co., Ltd.', port: 'Tokyo, Japan',
  product: 'Kopi Arabika Gayo, green bean',
  qty: 20000, unit: 92000,
  trucking: 6500000, packing: 9000000, handling: 4000000, docs: 2500000,
  margin: 12, duty: 0, fx: 16200, freight: 2100, containers: 1, incoterm: 'CNF',
  payMethod: 'partial', payAdvance: 30, payDays: 0, payNote: '',
}

export const emptyDetails: ShipDetails = { blNo: '', containerNo: '', vessel: '', etd: '', eta: '' }
export const emptyPacking: PackingDetails = {
  packType: '', packCount: '', unitKg: '', netKg: '', grossKg: '', cbm: '', marks: '',
}
// "Deal baru" mulai kosong, supaya data contoh tidak ikut terkirim ke buyer asli
export const emptyDeal: Deal = {
  ...initialDeal,
  buyer: '', port: '', product: '',
  qty: 0, unit: 0, trucking: 0, packing: 0, handling: 0, docs: 0, freight: 0,
}

export const sampleDeal: Deal = { ...initialDeal, buyer: 'CONTOH: Tokyo Foods' }
