import { useCallback, useEffect, useRef, useState } from 'react'

// Simpan 0,6 detik setelah perubahan terakhir, dan saat pindah tab
export function useAutoSave<T>(value: T, onSave: (v: T) => Promise<void>) {
  const [status, setStatus] = useState('')
  const saved = useRef(value)
  const latest = useRef({ value, onSave })
  useEffect(() => { latest.current = { value, onSave } })

  const run = useCallback(() => {
    const { value: v, onSave: save } = latest.current
    if (v === saved.current) return
    const prev = saved.current
    saved.current = v
    setStatus('Menyimpan...')
    save(v)
      .then(() => setStatus('Tersimpan otomatis'))
      .catch((e: Error) => {
        saved.current = prev
        setStatus('Gagal menyimpan: ' + e.message)
      })
  }, [])

  useEffect(() => {
    const t = setTimeout(run, 600)
    return () => clearTimeout(t)
  }, [value, run])
  useEffect(() => run, [run])

  return status
}
