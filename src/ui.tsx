import { useEffect, useId, useState, type ReactNode } from 'react'
import type { TrackedItem, TriStatus, PurchaseItem } from './types'
import { STATUS_LABEL, cycleStatus, uid } from './format'

export function Ornament() {
  return (
    <div className="ornament" aria-hidden="true">
      <span />
      <i>✦</i>
      <span />
    </div>
  )
}

export function PageHeader({ hindi, english, lede }: { hindi: string; english: string; lede?: ReactNode }) {
  return (
    <header className="page-head">
      <a className="back" href="#/">
        ← Home
      </a>
      <h1>
        <span className="hi" lang="hi">
          {hindi}
        </span>
        <span className="en">{english}</span>
      </h1>
      {lede ? <p className="lede">{lede}</p> : null}
    </header>
  )
}

export function Field({
  label,
  value,
  onChange,
  type = 'text',
  textarea = false,
  hint,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  type?: string
  textarea?: boolean
  hint?: string
}) {
  const id = useId()
  return (
    <label className="field" htmlFor={id}>
      <span>{label}</span>
      {textarea ? (
        <textarea id={id} rows={3} value={value} onChange={(event) => onChange(event.target.value)} />
      ) : (
        <input id={id} type={type} value={value} onChange={(event) => onChange(event.target.value)} />
      )}
      {hint ? <small className="hint">{hint}</small> : null}
    </label>
  )
}

export function NumberField({
  label,
  value,
  onChange,
  hint,
}: {
  label: string
  value: number | null
  onChange: (value: number | null) => void
  hint?: string
}) {
  const id = useId()
  return (
    <label className="field" htmlFor={id}>
      <span>{label}</span>
      <input
        id={id}
        inputMode="numeric"
        value={value ?? ''}
        onChange={(event) => {
          const text = event.target.value.trim()
          if (text === '') onChange(null)
          else if (/^\d+$/.test(text)) onChange(Number(text))
        }}
      />
      {hint ? <small className="hint">{hint}</small> : null}
    </label>
  )
}

export function StatusSelect({ value, onChange }: { value: TriStatus; onChange: (value: TriStatus) => void }) {
  return (
    <select className="bare" value={value} onChange={(event) => onChange(event.target.value as TriStatus)} aria-label="Status">
      <option value="not-done">Not done</option>
      <option value="in-progress">In progress</option>
      <option value="done">Done</option>
    </select>
  )
}

export function StatusPill({ value, onChange }: { value: TriStatus; onChange: (value: TriStatus) => void }) {
  return (
    <button type="button" className={`pill ${value === 'not-done' ? 'todo' : value === 'in-progress' ? 'progress' : 'done'}`} onClick={() => onChange(cycleStatus(value))}>
      {STATUS_LABEL[value]}
    </button>
  )
}

export function YesNo({
  value,
  onChange,
  yes = 'Yes',
  no = 'No',
}: {
  value: boolean
  onChange: (value: boolean) => void
  yes?: string
  no?: string
}) {
  return (
    <div className="yesno" role="group">
      <button type="button" className={value ? 'on' : ''} onClick={() => onChange(true)}>
        {yes}
      </button>
      <button type="button" className={!value ? 'on' : ''} onClick={() => onChange(false)}>
        {no}
      </button>
    </div>
  )
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [onClose])

  return (
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(event) => event.stopPropagation()}>
        <div className="sheet-head">
          <h2>{title}</h2>
          <button type="button" className="btn ghost tiny" onClick={onClose}>
            Close
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

function RemoveButton({ onRemove }: { onRemove: () => void }) {
  const [armed, setArmed] = useState(false)
  return (
    <button type="button" className="btn ghost tiny" onClick={() => (armed ? onRemove() : setArmed(true))}>
      {armed ? 'Confirm remove' : 'Remove'}
    </button>
  )
}

export function StatusList({
  items,
  onChange,
  noun,
  showQuantity = true,
}: {
  items: TrackedItem[]
  onChange: (items: TrackedItem[]) => void
  noun: string
  showQuantity?: boolean
}) {
  const [editing, setEditing] = useState<TrackedItem | null>(null)

  function save(item: TrackedItem) {
    const exists = items.some((row) => row.id === item.id)
    onChange(exists ? items.map((row) => (row.id === item.id ? item : row)) : [...items, item])
    setEditing(null)
  }

  return (
    <>
      <div className="panel-bar">
        <p className="hint">{items.length === 0 ? `No ${noun} yet.` : `${items.length} ${noun}`}</p>
        <button
          type="button"
          className="btn tiny"
          onClick={() => setEditing({ id: uid('item'), name: '', quantity: '', notes: '', status: 'not-done' })}
        >
          Add
        </button>
      </div>
      {items.length === 0 ? <div className="empty">Add the first {noun.replace(/s$/, '')} when you know it.</div> : null}
      {items.map((item) => (
        <div className="row" key={item.id}>
          <div className="row-main">
            <h3>{item.name || 'Untitled'}</h3>
            <div className="sub">
              {showQuantity && item.quantity ? `Qty ${item.quantity}` : null}
              {showQuantity && item.quantity && item.notes ? ' · ' : null}
              {item.notes}
            </div>
          </div>
          <div className="row-actions">
            <StatusPill value={item.status} onChange={(status) => onChange(items.map((row) => (row.id === item.id ? { ...row, status } : row)))} />
            <button type="button" className="btn ghost tiny" onClick={() => setEditing(item)}>
              Edit
            </button>
            <RemoveButton onRemove={() => onChange(items.filter((row) => row.id !== item.id))} />
          </div>
        </div>
      ))}
      {editing ? (
        <ItemSheet
          title={items.some((row) => row.id === editing.id) ? `Edit ${noun}` : `Add ${noun}`}
          item={editing}
          showQuantity={showQuantity}
          onClose={() => setEditing(null)}
          onSave={save}
        />
      ) : null}
    </>
  )
}

function ItemSheet({
  title,
  item,
  showQuantity,
  onClose,
  onSave,
}: {
  title: string
  item: TrackedItem
  showQuantity: boolean
  onClose: () => void
  onSave: (item: TrackedItem) => void
}) {
  const [draft, setDraft] = useState(item)
  return (
    <Sheet title={title} onClose={onClose}>
      <Field label="Name" value={draft.name} onChange={(name) => setDraft({ ...draft, name })} />
      {showQuantity ? (
        <Field label="Quantity" value={draft.quantity} onChange={(quantity) => setDraft({ ...draft, quantity })} />
      ) : null}
      <label className="field">
        <span>Status</span>
        <StatusSelect value={draft.status} onChange={(status) => setDraft({ ...draft, status })} />
      </label>
      <Field label="Notes" textarea value={draft.notes} onChange={(notes) => setDraft({ ...draft, notes })} />
      <button type="button" className="btn" onClick={() => draft.name.trim() && onSave({ ...draft, name: draft.name.trim() })}>
        Save
      </button>
    </Sheet>
  )
}

export function PurchaseList({
  items,
  onChange,
  noun,
}: {
  items: PurchaseItem[]
  onChange: (items: PurchaseItem[]) => void
  noun: string
}) {
  const [editing, setEditing] = useState<PurchaseItem | null>(null)
  const [draft, setDraft] = useState<PurchaseItem | null>(null)

  function open(item: PurchaseItem) {
    setEditing(item)
    setDraft(item)
  }

  return (
    <>
      <div className="panel-bar">
        <p className="hint">{items.length === 0 ? `No ${noun} yet.` : `${items.length} ${noun}`}</p>
        <button type="button" className="btn tiny" onClick={() => open({ id: uid('buy'), name: '', notes: '', purchased: false })}>
          Add
        </button>
      </div>
      {items.length === 0 ? <div className="empty">This list is empty. Add items as you decide them.</div> : null}
      {items.map((item) => (
        <div className="row" key={item.id}>
          <div className="row-main">
            <h3>{item.name || 'Untitled'}</h3>
            {item.notes ? <div className="sub">{item.notes}</div> : null}
          </div>
          <div className="row-actions">
            <button
              type="button"
              className={`pill ${item.purchased ? 'yes' : 'no'}`}
              onClick={() => onChange(items.map((row) => (row.id === item.id ? { ...row, purchased: !row.purchased } : row)))}
            >
              {item.purchased ? 'Purchased' : 'Not purchased'}
            </button>
            <button type="button" className="btn ghost tiny" onClick={() => open(item)}>
              Edit
            </button>
            <RemoveButton onRemove={() => onChange(items.filter((row) => row.id !== item.id))} />
          </div>
        </div>
      ))}
      {editing && draft ? (
        <Sheet title={items.some((row) => row.id === editing.id) ? 'Edit item' : 'Add item'} onClose={() => setEditing(null)}>
          <Field label="Name" value={draft.name} onChange={(name) => setDraft({ ...draft, name })} />
          <label className="field">
            <span>Purchased</span>
            <YesNo value={draft.purchased} onChange={(purchased) => setDraft({ ...draft, purchased })} yes="Purchased" no="Not purchased" />
          </label>
          <Field label="Notes" textarea value={draft.notes} onChange={(notes) => setDraft({ ...draft, notes })} />
          <button
            type="button"
            className="btn"
            onClick={() => {
              if (!draft.name.trim()) return
              const next = { ...draft, name: draft.name.trim() }
              const exists = items.some((row) => row.id === next.id)
              onChange(exists ? items.map((row) => (row.id === next.id ? next : row)) : [...items, next])
              setEditing(null)
            }}
          >
            Save
          </button>
        </Sheet>
      ) : null}
    </>
  )
}

export function useRoute(): string {
  const [hash, setHash] = useState(() => window.location.hash || '#/')
  useEffect(() => {
    const onChange = () => setHash(window.location.hash || '#/')
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  const path = hash.replace(/^#/, '')
  return path || '/'
}
