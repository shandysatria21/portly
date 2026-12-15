// Membuat dan mengunduh file CSV yang bisa dibuka di Excel.
// Pemisah titik koma dan BOM UTF-8 supaya terbaca benar di Excel dengan pengaturan regional Indonesia.
export function downloadCsv(filename: string, rows: string[][]) {
  // Cegah rumus Excel dari teks yang diketik pengguna (misalnya nama buyer diawali "=")
  const safe = (v: string) => (/^[=+\-@\t\r]/.test(v) ? "'" + v : v)
  const esc = (v: string) => '"' + safe(v).replace(/"/g, '""') + '"'
  const text = '\uFEFF' + rows.map((r) => r.map(esc).join(';')).join('\r\n')
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}