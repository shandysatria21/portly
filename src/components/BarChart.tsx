import { usd } from '../lib/format'
import type { MonthPoint } from '../types'

const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })

export default function BarChart({ data }: { data: MonthPoint[] }) {
  const W = 600
  const H = 220
  const base = 188
  const top = 26
  const max = Math.max(1, ...data.flatMap((d) => [d.a, d.b]))
  const group = W / data.length
  const bw = Math.min(30, group / 3)
  const h = (v: number) => ((base - top) * v) / max

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img"
      aria-label="Nilai quotation dan invoice per bulan">
      {[0, 0.5, 1].map((t) => (
        <line key={t} x1="0" x2={W} y1={base - (base - top) * t} y2={base - (base - top) * t} />
      ))}
      {data.map((d, i) => {
        const cx = group * i + group / 2
        return (
          <g key={d.label + i}>
            <rect className="a" x={cx - bw - 2} y={base - h(d.a)} width={bw} height={h(d.a)} rx="3">
              <title>{`${d.label}, nilai quotation: ${usd(d.a)}`}</title>
            </rect>
            <rect className="b" x={cx + 2} y={base - h(d.b)} width={bw} height={h(d.b)} rx="3">
              <title>{`${d.label}, sudah jadi invoice: ${usd(d.b)}`}</title>
            </rect>
            {d.a > 0 && (
              <text className="lbl" x={cx - bw / 2 - 2} y={base - h(d.a) - 5}>{compact.format(d.a)}</text>
            )}
            {d.b > 0 && (
              <text className="lbl" x={cx + bw / 2 + 2} y={base - h(d.b) - 5}>{compact.format(d.b)}</text>
            )}
            <text className="lbl" x={cx} y={base + 20}>{d.label}</text>
          </g>
        )
      })}
    </svg>
  )
}