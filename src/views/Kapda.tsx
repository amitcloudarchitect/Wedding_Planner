import { useMemo, useState } from 'react'
import { uid } from '../format'
import { usePlanner } from '../store'
import type { KapdaItem, TriStatus } from '../types'
import { Field, NumberField, PageHeader, Sheet, StatusPill, StatusSelect } from '../ui'

export function KapdaPage() {
  const { data, update } = usePlanner()
  const [editing, setEditing] = useState<KapdaItem | null>(null)
  const [garment, setGarment] = useState('All')
  const [status, setStatus] = useState<'All' | TriStatus>('All')
  const garments = ['All', ...new Set(data.kapda.map((row) => row.garment))]
  const visible = useMemo(
    () => data.kapda.filter((row) => (garment === 'All' || row.garment === garment) && (status === 'All' || row.status === status)),
    [data.kapda, garment, status],
  )
  const openCount = data.kapda.filter((row) => row.status !== 'done').length

  return (
    <>
      <PageHeader
        hindi="कपड़ा"
        english="Clothes"
        lede="Sarees, dhoti kurtas, and kurta pyjamas counted on the guest sheet. Change a household's clothes on the people page to add a new row. Rows you have already updated stay as you left them."
      />
      <section className="panel">
        <div className="panel-bar">
          <h2>{openCount} still to buy</h2>
          <button
            type="button"
            className="btn tiny"
            onClick={() =>
              setEditing({ id: uid('kapda'), personId: null, personName: '', garment: '', quantity: 1, status: 'not-done', notes: '' })
            }
          >
            Add a garment
          </button>
        </div>
        <div className="chips">
          {garments.map((name) => (
            <button type="button" key={name} className={`chip ${garment === name ? 'on' : ''}`} onClick={() => setGarment(name)}>
              {name}
            </button>
          ))}
          {(['All', 'not-done', 'in-progress', 'done'] as const).map((name) => (
            <button type="button" key={name} className={`chip ${status === name ? 'on' : ''}`} onClick={() => setStatus(name)}>
              {name === 'All' ? 'Any status' : name === 'not-done' ? 'Not done' : name === 'in-progress' ? 'In progress' : 'Done'}
            </button>
          ))}
        </div>
        {visible.length === 0 ? <div className="empty">No clothes in this view.</div> : null}
        {visible.map((row) => (
          <div className="row" key={row.id}>
            <div className="row-main">
              <h3>
                {row.garment || 'Garment'}
                {row.quantity != null ? ` × ${row.quantity}` : ''}
              </h3>
              <div className="sub">
                {row.personName || 'No one named'}
                {row.notes ? ` · ${row.notes}` : ''}
              </div>
            </div>
            <div className="row-actions">
              <StatusPill
                value={row.status}
                onChange={(next) =>
                  update((draft) => {
                    const item = draft.kapda.find((entry) => entry.id === row.id)
                    if (item) item.status = next
                  })
                }
              />
              <button type="button" className="btn ghost tiny" onClick={() => setEditing(structuredClone(row))}>
                Edit
              </button>
              <button
                type="button"
                className="btn ghost tiny"
                onClick={() => update((draft) => (draft.kapda = draft.kapda.filter((entry) => entry.id !== row.id)))}
              >
                Remove
              </button>
            </div>
          </div>
        ))}
      </section>
      {editing ? (
        <KapdaSheet
          item={editing}
          people={data.people.map((person) => ({ id: person.id, name: person.name }))}
          onClose={() => setEditing(null)}
          onSave={(item) => {
            update((draft) => {
              const index = draft.kapda.findIndex((row) => row.id === item.id)
              if (index >= 0) draft.kapda[index] = item
              else draft.kapda.unshift(item)
            })
            setEditing(null)
          }}
        />
      ) : null}
    </>
  )
}

function KapdaSheet({
  item,
  people,
  onClose,
  onSave,
}: {
  item: KapdaItem
  people: { id: string; name: string }[]
  onClose: () => void
  onSave: (item: KapdaItem) => void
}) {
  const [draft, setDraft] = useState(item)
  return (
    <Sheet title="Clothes" onClose={onClose}>
      <Field label="Garment" value={draft.garment} onChange={(garment) => setDraft({ ...draft, garment })} />
      <NumberField label="Quantity" value={draft.quantity} onChange={(quantity) => setDraft({ ...draft, quantity })} />
      <label className="field">
        <span>For whom</span>
        <select
          className="bare"
          value={draft.personId ?? ''}
          onChange={(event) => {
            const personId = event.target.value || null
            const person = people.find((row) => row.id === personId)
            setDraft({ ...draft, personId, personName: person?.name ?? draft.personName })
          }}
        >
          <option value="">Not linked to the list</option>
          {people.map((person) => (
            <option key={person.id} value={person.id}>
              {person.name}
            </option>
          ))}
        </select>
      </label>
      <Field
        label="Name on the row"
        value={draft.personName}
        onChange={(personName) => setDraft({ ...draft, personName })}
      />
      <label className="field">
        <span>Purchase</span>
        <StatusSelect value={draft.status} onChange={(status) => setDraft({ ...draft, status })} />
      </label>
      <Field label="Notes" textarea value={draft.notes} onChange={(notes) => setDraft({ ...draft, notes })} />
      <button type="button" className="btn" onClick={() => draft.garment.trim() && onSave({ ...draft, garment: draft.garment.trim() })}>
        Save
      </button>
    </Sheet>
  )
}
