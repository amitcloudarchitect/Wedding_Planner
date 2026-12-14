import { useMemo, useState } from 'react'
import { FUNCTION_NAV } from '../routes'
import { usePlanner } from '../store'
import type { FunctionId, RitualGroup, RitualItem } from '../types'
import { Field, PageHeader, Sheet, YesNo } from '../ui'
import { GeneralNav, PlanningNav, SectionTabs } from './DayPlan'
import { uid } from '../format'

const FUNCTIONS = FUNCTION_NAV

export function RitualsPage({ part }: { part: 'overview' | 'prep' }) {
  if (part === 'overview') return <RitualOverview />
  return <RitualEditor />
}

function RitualOverview() {
  const { data } = usePlanner()
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({})
  return (
    <>
      <PageHeader hindi="विध सामग्री" english="Ritual materials" />
      <PlanningNav current="rituals" />
      <SectionTabs base="general/rituals" part="overview" />
      <section className="panel">
        <h2>Purchased and pending</h2>
        {FUNCTIONS.map((entry) => {
          const rows = data.rituals.filter((row) => row.functionId === entry.id)
          const purchased = rows.filter((row) => row.purchased)
          const pending = rows.filter((row) => !row.purchased)
          const open = openSections[entry.id] ?? false
          return (
            <div className="fold-block" key={entry.id}>
              <button type="button" className="fold-heading" aria-expanded={open} onClick={() => setOpenSections((current) => ({ ...current, [entry.id]: !open }))}>
                <span>{entry.label}</span>
                <span className="fold-side">
                  <span className="fold-meta">
                    {purchased.length} purchased · {pending.length} pending
                  </span>
                  <span className="fold-chev" aria-hidden="true">
                    {open ? '▾' : '▸'}
                  </span>
                </span>
              </button>
              {open ? (
                <div className="fold-body">
                  {rows.length === 0 ? <p className="note">No rituals yet.</p> : null}
                  {[...new Set(rows.map(item=>item.vidh))].map(name=>{
                    const items = rows.filter(item=>item.vidh === name)
                    return <details className="sub-fold" key={name}>
                      <summary>{name || 'Other materials'} · {items.length} items</summary>
                      {items.map((item) => (
                    <div className="stay-person" key={item.id}>
                      <strong>{item.name || 'Untitled'}</strong>
                      <div className="sub">
                        {item.vidh ? `${item.vidh} · ` : ''}
                        {item.count.trim() ? `Qty ${item.count.trim()} · ` : ''}
                        {item.purchased ? 'Purchased' : 'Pending'}
                      </div>
                    </div>
                      ))}
                    </details>
                  })}
                </div>
              ) : null}
            </div>
          )
        })}
      </section>
    </>
  )
}

function RitualEditor() {
  const { data, update } = usePlanner()
  const [fn, setFn] = useState<'all' | FunctionId>('all')
  const [vidh, setVidh] = useState('All')
  const [bought, setBought] = useState<'all' | 'yes' | 'no'>('all')
  const [editing, setEditing] = useState<RitualItem | null>(null)
  const [editingGroup, setEditingGroup] = useState<RitualGroup | null>(null)
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({})
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({})

  const vidhs = useMemo(() => ['All', ...new Set(data.ritualGroups.map((group) => group.name).filter(Boolean))], [data.ritualGroups])
  const visible = data.rituals.filter((row) => {
    if (fn !== 'all' && row.functionId !== fn) return false
    if (vidh !== 'All' && row.vidh !== vidh) return false
    if (bought === 'yes' && !row.purchased) return false
    if (bought === 'no' && row.purchased) return false
    return true
  })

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

  function saveGroup(next: RitualGroup) {
    const name = next.name.trim()
    if (!name) return
    update((draft) => {
      const previous = draft.ritualGroups.find((group) => group.id === next.id)
      if (!previous) {
        if (!draft.ritualGroups.some((group) => group.functionId === next.functionId && group.name === name)) {
          draft.ritualGroups.push({ ...next, name })
        }
        return
      }
      for (const item of draft.rituals) {
        if (item.functionId === previous.functionId && item.vidh === previous.name) {
          item.vidh = name
          item.functionId = next.functionId
        }
      }
      const clash = draft.ritualGroups.find((group) => group.id !== previous.id && group.functionId === next.functionId && group.name === name)
      if (clash) draft.ritualGroups = draft.ritualGroups.filter((group) => group.id !== previous.id)
      else {
        previous.name = name
        previous.functionId = next.functionId
      }
    })
    setEditingGroup(null)
    if (vidh !== 'All') setVidh(name)
  }

  function removeGroup(group: RitualGroup) {
    const count = data.rituals.filter((row) => row.functionId === group.functionId && row.vidh === group.name).length
    const label = group.name || 'this ritual'
    const message = count ? `Remove ${label} and its ${count} item${count === 1 ? '' : 's'}?` : `Remove ${label}?`
    if (!window.confirm(message)) return
    update((draft) => {
      draft.rituals = draft.rituals.filter((row) => !(row.functionId === group.functionId && row.vidh === group.name))
      draft.ritualGroups = draft.ritualGroups.filter((row) => row.id !== group.id)
    })
    if (vidh === group.name) setVidh('All')
  }

  const sections = FUNCTIONS.filter((entry) => fn === 'all' || entry.id === fn).map((entry) => ({
    ...entry,
    groups: data.ritualGroups
      .filter((group) => group.functionId === entry.id && (vidh === 'All' || group.name === vidh))
      .map((group) => ({
        group,
        items: visible.filter((row) => row.functionId === group.functionId && row.vidh === group.name),
      }))
      .filter((row) => bought === 'all' || row.items.length > 0),
  }))

  return (
    <>
      <PageHeader hindi="विध सामग्री" english="Ritual materials · Preparation" />
      <GeneralNav current="rituals" />
      <SectionTabs base="general/rituals" part="prep" />
      <section className="panel">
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
            <span>Ritual</span>
            <select className="bare" value={vidhs.includes(vidh) ? vidh : 'All'} onChange={(event) => setVidh(event.target.value)}>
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
              <option value="no">Pending</option>
              <option value="yes">Purchased</option>
            </select>
          </label>
        </div>
      </section>

      <section className="panel">
        <div className="panel-bar">
          <h2>{visible.length} shown</h2>
          <div className="row-actions">
            <button
              type="button"
              className="btn tiny"
              onClick={() => setEditingGroup({ id: uid('vidh'), name: '', functionId: fn === 'all' ? 'shaadi' : fn })}
            >
              Add a ritual
            </button>
            <button
              type="button"
              className="btn ghost tiny"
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
              Add an item
            </button>
          </div>
        </div>
        {sections.length === 0 ? <div className="empty">Nothing in this filter. Add a ritual, or choose another function.</div> : null}
        {sections.map((entry) => {
          const sectionOpen = openSections[entry.id] ?? (fn !== 'all' || vidh !== 'All')
          return (
            <div className="ritual-function" key={entry.id}>
              <button
                type="button"
                className="fold-heading"
                aria-expanded={sectionOpen}
                onClick={() => setOpenSections((current) => ({ ...current, [entry.id]: !sectionOpen }))}
              >
                {entry.label}
                <span className="fold-chev" aria-hidden="true">
                  {sectionOpen ? '▾' : '▸'}
                </span>
              </button>
              {sectionOpen && entry.groups.length === 0 ? (
                <>
                  <p className="hint">No rituals yet.</p>
                  <button
                    type="button"
                    className="btn ghost tiny"
                    onClick={() => setEditingGroup({ id: uid('vidh'), name: '', functionId: entry.id })}
                  >
                    Add a ritual
                  </button>
                </>
              ) : null}
              {sectionOpen && entry.groups.length > 0
                ? entry.groups.map(({ group, items }) => {
                    const groupOpen = openGroups[group.id] ?? (vidh !== 'All')
                    return (
                      <div key={group.id}>
                        <button
                          type="button"
                          className="fold-heading ritual"
                          aria-expanded={groupOpen}
                          onClick={() => setOpenGroups((current) => ({ ...current, [group.id]: !groupOpen }))}
                        >
                          {group.name || 'Ritual not set'}
                          <span className="fold-chev" aria-hidden="true">
                            {groupOpen ? '▾' : '▸'}
                          </span>
                        </button>
                        <div className="ritual-head">
                          <div className="row-actions">
                            <button type="button" className="btn ghost tiny" onClick={() => setEditingGroup(group)}>
                              Rename
                            </button>
                            <button
                              type="button"
                              className="btn ghost tiny"
                              onClick={() =>
                                setEditing({
                                  id: uid('rit'),
                                  name: '',
                                  count: '',
                                  vidh: group.name,
                                  functionId: group.functionId,
                                  purchased: false,
                                  notes: '',
                                })
                              }
                            >
                              Add an item
                            </button>
                            <button type="button" className="btn ghost tiny" onClick={() => removeGroup(group)}>
                              Remove ritual
                            </button>
                          </div>
                        </div>
                        {groupOpen ? (
                          items.length === 0 ? (
                            <p className="hint">No items in this ritual yet.</p>
                          ) : (
                            items.map((item) => (
                              <div className="row" key={item.id}>
                                <div className="row-main">
                                  <h3>{item.name || 'Untitled'}</h3>
                                  <div className="sub">
                                    <span className="qty">{item.count.trim() || '—'}</span>
                                    Quantity{item.notes ? ` · ${item.notes}` : ''}
                                  </div>
                                </div>
                                <div className="row-actions">
                                  <button type="button" className={`pill ${item.purchased ? 'yes' : 'no'}`} onClick={() => save({ ...item, purchased: !item.purchased })}>
                                    {item.purchased ? 'Purchased' : 'Pending'}
                                  </button>
                                  <button type="button" className="btn ghost tiny" onClick={() => setEditing(item)}>
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    className="btn ghost tiny"
                                    onClick={() => {
                                      if (window.confirm(`Remove ${item.name || 'this item'}?`)) remove(item.id)
                                    }}
                                  >
                                    Remove
                                  </button>
                                </div>
                              </div>
                            ))
                          )
                        ) : null}
                      </div>
                    )
                  })
                : null}
            </div>
          )
        })}
      </section>
      {editing ? <RitualSheet item={editing} rituals={vidhs.filter((name) => name !== 'All')} onClose={() => setEditing(null)} onSave={save} /> : null}
      {editingGroup ? <RitualGroupSheet group={editingGroup} onClose={() => setEditingGroup(null)} onSave={saveGroup} /> : null}
    </>
  )
}

function RitualGroupSheet({
  group,
  onClose,
  onSave,
}: {
  group: RitualGroup
  onClose: () => void
  onSave: (group: RitualGroup) => void
}) {
  const [draft, setDraft] = useState(group)
  const isNew = !group.name
  return (
    <Sheet title={isNew ? 'New ritual' : 'Rename ritual'} onClose={onClose}>
      <Field label="Ritual" value={draft.name} onChange={(name) => setDraft({ ...draft, name })} />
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
      <button type="button" className="btn" onClick={() => draft.name.trim() && onSave(draft)}>
        Save
      </button>
    </Sheet>
  )
}

function RitualSheet({
  item,
  rituals,
  onClose,
  onSave,
}: {
  item: RitualItem
  rituals: string[]
  onClose: () => void
  onSave: (item: RitualItem) => void
}) {
  const [draft, setDraft] = useState(item)
  return (
    <Sheet title={item.name ? item.name : 'New item'} onClose={onClose}>
      <Field label="Item" value={draft.name} onChange={(name) => setDraft({ ...draft, name })} />
      <Field
        label="Quantity"
        value={draft.count}
        onChange={(count) => setDraft({ ...draft, count })}
        hint="Type a quantity. Fill one in even when the sheet had no number."
      />
      <label className="field">
        <span>Ritual</span>
        <input className="bare" list="vidhs" value={draft.vidh} onChange={(event) => setDraft({ ...draft, vidh: event.target.value })} />
        <datalist id="vidhs">
          {rituals.map((name) => (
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
        <YesNo value={draft.purchased} onChange={(purchased) => setDraft({ ...draft, purchased })} yes="Purchased" no="Pending" />
      </label>
      <Field label="Notes" textarea value={draft.notes} onChange={(notes) => setDraft({ ...draft, notes })} />
      <button type="button" className="btn" onClick={() => draft.name.trim() && onSave({ ...draft, name: draft.name.trim(), count: draft.count.trim(), vidh: draft.vidh.trim() })}>
        Save
      </button>
    </Sheet>
  )
}
