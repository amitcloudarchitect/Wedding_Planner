import { useMemo, useState } from 'react'
import { FUNCTION_NAV } from '../routes'
import { usePlanner } from '../store'
import type { FunctionId, RitualItem } from '../types'
import { Field, PageHeader, Sheet, YesNo } from '../ui'
import { GeneralNav } from './DayPlan'
import { uid } from '../format'

const FUNCTIONS = FUNCTION_NAV

export function RitualsPage() {
  const { data, update } = usePlanner()
  const [fn, setFn] = useState<'all' | FunctionId>('all')
  const [vidh, setVidh] = useState('All')
  const [bought, setBought] = useState<'all' | 'yes' | 'no'>('all')
  const [editing, setEditing] = useState<RitualItem | null>(null)

  const vidhs = useMemo(() => ['All', ...new Set(data.rituals.map((row) => row.vidh).filter(Boolean))], [data.rituals])
  const visible = data.rituals.filter((row) => {
    if (fn !== 'all' && row.functionId !== fn) return false
    if (vidh !== 'All' && row.vidh !== vidh) return false
    if (bought === 'yes' && !row.purchased) return false
    if (bought === 'no' && row.purchased) return false
    return true
  })
  const open = data.rituals.filter((row) => !row.purchased).length

  function save(item: RitualItem) {
    update((draft) => {
      const index = draft.rituals.findIndex((row) => row.id === item.id)
      if (index >= 0) draft.rituals[index] = item
      else draft.rituals.push(item)
    })
    setEditing(null)
  }

  function remove(id: string) {
    update((draft) => {
      draft.rituals = draft.rituals.filter((row) => row.id !== id)
    })
  }

  const groups = FUNCTIONS.map((entry) => ({
    ...entry,
    vidhs: groupBy(visible.filter((row) => row.functionId === entry.id), (row) => row.vidh),
  })).filter((entry) => entry.vidhs.length)

  return (
    <>
      <PageHeader
        hindi="विध सामग्री"
        english="Ritual materials"
        lede="Copied from the handwritten Mithila vidh list. Each row keeps its ritual, a count where the sheet gave one, and whether it is purchased. The ritual is placed on the nearest function. Haldi, Sangeet, and Siddhant have no separate list on that sheet."
      />
      <GeneralNav current="rituals" />
      <section className="panel">
        <div className="stats">
          <div className="stat">
            <b>{data.rituals.length}</b>
            <span>Rows</span>
          </div>
          <div className="stat">
            <b>{open}</b>
            <span>Not purchased</span>
          </div>
          <div className="stat">
            <b>{data.rituals.length - open}</b>
            <span>Purchased</span>
          </div>
        </div>
        <div className="grid-3">
          <label className="field">
            <span>Function</span>
            <select className="bare" value={fn} onChange={(event) => setFn(event.target.value as 'all' | FunctionId)}>
              <option value="all">All functions</option>
              {FUNCTIONS.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Vidh</span>
            <select className="bare" value={vidh} onChange={(event) => setVidh(event.target.value)}>
              {vidhs.map((name) => (
                <option key={name} value={name}>
                  {name === 'All' ? 'All rituals' : name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Purchased</span>
            <select className="bare" value={bought} onChange={(event) => setBought(event.target.value as 'all' | 'yes' | 'no')}>
              <option value="all">All</option>
              <option value="no">Not purchased</option>
              <option value="yes">Purchased</option>
            </select>
          </label>
        </div>
      </section>

      <section className="panel">
        <div className="panel-bar">
          <h2>{visible.length} shown</h2>
          <button
            type="button"
            className="btn tiny"
            onClick={() =>
              setEditing({
                id: uid('rit'),
                name: '',
                count: '',
                vidh: vidh === 'All' ? '' : vidh,
                functionId: fn === 'all' ? 'shaadi' : fn,
                purchased: false,
                notes: '',
              })
            }
          >
            Add a row
          </button>
        </div>
        {groups.length === 0 ? <div className="empty">Nothing in this filter. Add a row, or choose another function.</div> : null}
        {groups.map((entry) => (
          <div key={entry.id}>
            <h3>{entry.label}</h3>
            {entry.vidhs.map(([name, items]) => (
              <div key={name}>
                <p className="note">{name || 'Ritual not set'}</p>
                {items.map((item) => (
                  <div className="row" key={item.id}>
                    <div className="row-main">
                      <h3>{item.name || 'Untitled'}</h3>
                      <div className="sub">
                        {item.count ? `Count ${item.count}` : 'Count not on the sheet'}
                        {item.notes ? ` · ${item.notes}` : ''}
                      </div>
                    </div>
                    <div className="row-actions">
                      <button
                        type="button"
                        className={`pill ${item.purchased ? 'yes' : 'no'}`}
                        onClick={() => save({ ...item, purchased: !item.purchased })}
                      >
                        {item.purchased ? 'Purchased' : 'Not purchased'}
                      </button>
                      <button type="button" className="btn ghost tiny" onClick={() => setEditing(item)}>
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn ghost tiny"
                        onClick={() => {
                          if (window.confirm(`Remove ${item.name || 'this row'}?`)) remove(item.id)
                        }}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        ))}
      </section>
      {editing ? (
        <RitualSheet
          item={editing}
          vidhs={vidhs.filter((name) => name !== 'All')}
          onClose={() => setEditing(null)}
          onSave={save}
        />
      ) : null}
    </>
  )
}

function RitualSheet({
  item,
  vidhs,
  onClose,
  onSave,
}: {
  item: RitualItem
  vidhs: string[]
  onClose: () => void
  onSave: (item: RitualItem) => void
}) {
  const [draft, setDraft] = useState(item)
  return (
    <Sheet title={item.name ? item.name : 'New ritual row'} onClose={onClose}>
      <Field label="Item" value={draft.name} onChange={(name) => setDraft({ ...draft, name })} />
      <Field label="Count" value={draft.count} onChange={(count) => setDraft({ ...draft, count })} hint="Leave blank when the sheet did not give a number." />
      <label className="field">
        <span>Vidh</span>
        <input className="bare" list="vidhs" value={draft.vidh} onChange={(event) => setDraft({ ...draft, vidh: event.target.value })} />
        <datalist id="vidhs">
          {vidhs.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
      </label>
      <label className="field">
        <span>Function</span>
        <select className="bare" value={draft.functionId} onChange={(event) => setDraft({ ...draft, functionId: event.target.value as FunctionId })}>
          {FUNCTIONS.map((entry) => (
            <option key={entry.id} value={entry.id}>
              {entry.label}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>Purchased</span>
        <YesNo value={draft.purchased} onChange={(purchased) => setDraft({ ...draft, purchased })} yes="Purchased" no="Not purchased" />
      </label>
      <Field label="Notes" textarea value={draft.notes} onChange={(notes) => setDraft({ ...draft, notes })} />
      <button type="button" className="btn" onClick={() => draft.name.trim() && onSave({ ...draft, name: draft.name.trim() })}>
        Save
      </button>
    </Sheet>
  )
}

function groupBy<T>(items: T[], key: (item: T) => string): [string, T[]][] {
  const order: string[] = []
  const map = new Map<string, T[]>()
  for (const item of items) {
    const name = key(item)
    const list = map.get(name)
    if (list) list.push(item)
    else {
      order.push(name)
      map.set(name, [item])
    }
  }
  return order.map((name) => [name, map.get(name) ?? []])
}
