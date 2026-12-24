import { useState } from 'react'
import type { NextStep } from '../lib/nextStep'
import IconButton from './IconButton'
import '../guide.css'

const KEY = 'portly-guide-closed'

const readClosed = () => {
  try { return localStorage.getItem(KEY) === '1' } catch { return false }
}

interface Props {
  guide: NextStep
  showGo: boolean
  onGo: () => void
}

export default function GuideCard({ guide, showGo, onGo }: Props) {
  const [closed, setClosed] = useState(readClosed)

  const toggle = (v: boolean) => {
    setClosed(v)
    try { localStorage.setItem(KEY, v ? '1' : '0') } catch { /* tidak wajib tersimpan */ }
  }

  if (closed) {
    return (
      <div className="guide-mini">
        <IconButton icon="check" tone="pri" label="Tampilkan panduan" onClick={() => toggle(false)} />
      </div>
    )
  }

  return (
    <aside className="guide" aria-live="polite">
      <div className="guide-top">
        <small>Langkah berikutnya</small>
        <IconButton icon="x" label="Kecilkan panduan" onClick={() => toggle(true)} />
      </div>
      <b>{guide.title}</b>
      <p>{guide.help}</p>
      {showGo && (
        <div className="guide-go">
          <IconButton icon="next" tone="pri" label={guide.title} onClick={onGo} />
        </div>
      )}
    </aside>
  )
}
