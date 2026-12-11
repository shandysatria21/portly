const nf = (n: number, d = 0) =>
  new Intl.NumberFormat('id-ID', { maximumFractionDigits: d, minimumFractionDigits: d }).format(n)

export const num = nf
export const usd = (n: number) => 'USD ' + nf(n, 2)
export const idr = (n: number) => 'Rp ' + nf(n)
export const today = () =>
  new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })