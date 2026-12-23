import type { ChecklistItem } from '../lib/shipmentChecklist'

interface Props {
  items: ChecklistItem[]
  onToggle: (id: string, checked: boolean) => void
  disabled?: boolean
}

export default function ShipmentChecklist({ items, onToggle, disabled }: Props) {
  const done = items.filter((i) => i.done).length

  return (
    <>
      <h3>Kesiapan shipment ({done}/{items.length})</h3>
      <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        {items.map((i) => (
          <li key={i.id}>
            <label style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '4px 0' }}>
              <input type="checkbox" style={{ width: 'auto' }} checked={i.done}
                disabled={disabled || i.auto}
                onChange={(e) => onToggle(i.id, e.target.checked)} />
              <span>{i.label}{i.auto && <small> (otomatis)</small>}</span>
            </label>
          </li>
        ))}
      </ul>
    </>
  )
}
