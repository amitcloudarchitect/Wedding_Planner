import { useMemo, useState } from 'react'
import { usePlanner } from '../store'
import type { Person } from '../types'
import { PageHeader } from '../ui'

type InviteFlag = 'invited' | 'physical' | 'online'

export function InvitesPage({ embedded = false }: { embedded?: boolean }) {
  const { data, update } = usePlanner()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<'all' | 'yes' | 'no' | 'call'>('all')
  const [selected, setSelected] = useState<string[]>([])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return data.people.filter((person) => {
      if (filter === 'yes' && !person.invited) return false
      if (filter === 'no' && person.invited) return false
      if (filter === 'call' && !person.intimationByCall) return false
      if (!q) return true
      return `${person.name} ${person.group}`.toLowerCase().includes(q)
    })
  }, [data.people, query, filter])

  const invited = data.people.filter((person) => person.invited).length
  const physical = data.people.filter((person) => person.physicalInvite === 'done').length
  const online = data.people.filter((person) => person.onlineInvite === 'done').length

  function apply(ids: string[], flag: InviteFlag, value: boolean) {
    update((draft) => {
      for (const person of draft.people) {
        if (!ids.includes(person.id)) continue
        if (flag === 'invited') person.invited = value
        if (flag === 'physical') person.physicalInvite = value ? 'done' : 'not-done'
        if (flag === 'online') person.onlineInvite = value ? 'done' : 'not-done'
      }
    })
  }

  function toggle(id: string) {
    setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]))
  }

  return (
    <>
      {embedded ? (
        <section className="panel">
          <h2>Invitations</h2>
          <p className="note">Mark each household invited or not, and whether the physical card and the online card have gone out. Select several people to update them together.</p>
        </section>
      ) : (
        <PageHeader
          hindi="निमंत्रण"
          english="Invitations"
          lede="Mark each household invited or not, and whether the physical card and the online card have gone out. Select several people to update them together. The online card design itself is done; sending it is tracked here."
        />
      )}
      <section className="panel">
        <div className="stats">
          <div className="stat">
            <b>{invited}</b>
            <span>Invited</span>
          </div>
          <div className="stat">
            <b>{physical}</b>
            <span>Physical card done</span>
          </div>
          <div className="stat">
            <b>{online}</b>
            <span>Online card done</span>
          </div>
        </div>
        <div className="search">
          <input className="bare" placeholder="Search people" value={query} onChange={(event) => setQuery(event.target.value)} />
        </div>
        <div className="chips">
          {(
            [
              ['all', 'Everyone'],
              ['yes', 'Invited'],
              ['no', 'Not invited'],
              ['call', 'By call'],
            ] as const
          ).map(([id, label]) => (
            <button type="button" key={id} className={`chip ${filter === id ? 'on' : ''}`} onClick={() => setFilter(id)}>
              {label}
            </button>
          ))}
          <button
            type="button"
            className="chip"
            onClick={() => setSelected(selected.length === visible.length ? [] : visible.map((person) => person.id))}
          >
            {selected.length === visible.length && visible.length > 0 ? 'Clear selection' : 'Select these'}
          </button>
        </div>
        {visible.map((person) => (
          <InviteRow key={person.id} person={person} selected={selected.includes(person.id)} onToggle={() => toggle(person.id)} onApply={apply} />
        ))}
      </section>
      {selected.length > 0 ? (
        <div className="toolbar">
          <strong>{selected.length} selected</strong>
          <button type="button" className="btn tiny" onClick={() => apply(selected, 'invited', true)}>
            Invited
          </button>
          <button type="button" className="btn ghost tiny" onClick={() => apply(selected, 'invited', false)}>
            Not invited
          </button>
          <button type="button" className="btn tiny" onClick={() => apply(selected, 'physical', true)}>
            Physical done
          </button>
          <button type="button" className="btn ghost tiny" onClick={() => apply(selected, 'physical', false)}>
            Physical not done
          </button>
          <button type="button" className="btn tiny" onClick={() => apply(selected, 'online', true)}>
            Online done
          </button>
          <button type="button" className="btn ghost tiny" onClick={() => apply(selected, 'online', false)}>
            Online not done
          </button>
        </div>
      ) : null}
    </>
  )
}

function InviteRow({
  person,
  selected,
  onToggle,
  onApply,
}: {
  person: Person
  selected: boolean
  onToggle: () => void
  onApply: (ids: string[], flag: InviteFlag, value: boolean) => void
}) {
  return (
    <article className="person-card">
      <div>
        <label className="checkline">
          <input type="checkbox" checked={selected} onChange={onToggle} />
          <h3>{person.name}</h3>
        </label>
        <div className="sub">
          {person.group}
          {person.intimationByCall ? ' · intimation by call' : ''}
        </div>
      </div>
      <div className="row-actions">
        <button type="button" className={`pill ${person.invited ? 'yes' : 'no'}`} onClick={() => onApply([person.id], 'invited', !person.invited)}>
          {person.invited ? 'Invited' : 'Not invited'}
        </button>
        <button
          type="button"
          className={`pill ${person.physicalInvite === 'done' ? 'done' : 'todo'}`}
          onClick={() => onApply([person.id], 'physical', person.physicalInvite !== 'done')}
        >
          Physical {person.physicalInvite === 'done' ? 'done' : 'not done'}
        </button>
        <button
          type="button"
          className={`pill ${person.onlineInvite === 'done' ? 'done' : 'todo'}`}
          onClick={() => onApply([person.id], 'online', person.onlineInvite !== 'done')}
        >
          Online {person.onlineInvite === 'done' ? 'done' : 'not done'}
        </button>
      </div>
    </article>
  )
}
