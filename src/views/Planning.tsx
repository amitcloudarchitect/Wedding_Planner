import { useState } from 'react'
import { uid, formatDate } from '../format'
import { usePlanner } from '../store'
import type { PlanEntry } from '../types'
import { GeneralNav } from './DayPlan'
import { Field, PageHeader, Sheet, StatusPill, StatusSelect, YesNo } from '../ui'

export function Planning({ groom, entry }: { groom: boolean; entry?: string }) {
  const { data, update } = usePlanner()
  const key = groom ? 'groomItems' : 'activities'
  const rows = data[key] ?? []
  const [draft, setDraft] = useState<PlanEntry | null>(() => rows.find((row) => encodeURIComponent(row.id) === entry) ?? null)
  const title = groom ? 'Gifts for the Groom' : 'Activities & owners'
  const noun = groom ? 'item' : 'activity'
  const done = rows.filter((row) => row.status === 'done').length
  const bought = rows.filter((row) => row.status !== 'not-done').length

  function save(entry: PlanEntry) {
    update((plan) => {
      const list = plan[key] ??= []
      const index = list.findIndex((row) => row.id === entry.id)
      if (index < 0) list.push(entry)
      else list[index] = entry
    })
    setDraft(null)
  }

  function remove(entry: PlanEntry) {
    if (window.confirm(`Remove ${entry.name}?`)) {
      update((plan) => { plan[key] = (plan[key] ?? []).filter((row) => row.id !== entry.id) })
    }
  }

  return (
    <>
    <PageHeader hindi="सामान्य" english={title} />
    <GeneralNav current={groom ? 'groom' : 'activities'} />
    <details className="panel home-fold" open>
      <summary>{title}<small>{rows.length ? groom
        ? `${bought}/${rows.length} bought · ${done} given`
        : `${done}/${rows.length} done` : `Add ${noun}`}</small></summary>
      {rows.map((row) => (
        <article className="guest-line" key={row.id}>
          <div>
            <strong>{row.name}</strong>
            <div className="sub">{row.date && formatDate(row.date) + ' · '}{row.owner || 'Unassigned'}{row.notes && ` · ${row.notes}`}</div>
          </div>
          <div className="guest-tools">
            {groom ? <>
              <button className={`pill ${row.status === 'not-done' ? 'todo' : 'done'}`}
                disabled={row.status === 'done'}
                onClick={() => save({ ...row, status: row.status === 'not-done' ? 'in-progress' : 'not-done' })}>
                {row.status === 'not-done' ? 'To purchase' : 'Purchased'}
              </button>
              <button className={`pill ${row.status === 'done' ? 'done' : 'todo'}`}
                onClick={() => save({ ...row, status: row.status === 'done' ? 'in-progress' : 'done' })}>
                {row.status === 'done' ? 'Given' : 'Not given'}
              </button>
            </> : <StatusPill value={row.status} onChange={(status) => save({ ...row, status })} />}
            <button className="btn ghost tiny" onClick={() => setDraft(row)}>Edit</button>
            <button className="btn ghost tiny" onClick={() => remove(row)}>Remove</button>
          </div>
        </article>
      ))}
      <button className="btn tiny" onClick={() => setDraft({ id: uid(key), name: '', owner: '', notes: '', status: 'not-done' })}>
        Add {noun}
      </button>
      {draft && (
        <Sheet title={`${rows.some((row) => row.id === draft.id) ? 'Edit' : 'Add'} ${noun}`} onClose={() => setDraft(null)}>
          <Field label={groom ? 'Item for groom' : 'Activity'} value={draft.name} onChange={(name) => setDraft({ ...draft, name })} />
          <Field label="Owner" value={draft.owner} onChange={(owner) => setDraft({ ...draft, owner })} />
          <Field label="Planned date (optional)" type="date" value={draft.date ?? ''} onChange={(date) => setDraft({ ...draft, date })} />
          {groom ? <>
            <div className="field">
              <span>Purchase</span>
              <YesNo yes="Purchased" no="To purchase" value={draft.status !== 'not-done'}
                onChange={(yes) => setDraft({ ...draft, status: yes ? draft.status === 'done' ? 'done' : 'in-progress' : 'not-done' })} />
            </div>
            <div className="field">
              <span>Handover</span>
              <YesNo yes="Given" no="Not given" value={draft.status === 'done'}
                onChange={(yes) => setDraft({ ...draft, status: yes ? 'done' : draft.status === 'done' ? 'in-progress' : draft.status })} />
              <small className="hint">Marking an item given also marks it purchased.</small>
            </div>
          </> : <StatusSelect value={draft.status} onChange={(status) => setDraft({ ...draft, status })} />}
          <Field label="Notes" textarea value={draft.notes} onChange={(notes) => setDraft({ ...draft, notes })} />
          <button className="btn" disabled={!draft.name.trim()} onClick={() => save({ ...draft, name: draft.name.trim(), owner: draft.owner.trim() })}>Save</button>
        </Sheet>
      )}
    </details>
    </>
  )
}
