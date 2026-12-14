import { useMemo, useState } from 'react'
import { assignmentLabel, garmentChoices, guestGroups, peopleInGroup, uid } from '../format'
import { usePlanner } from '../store'
import type { KapdaItem, Person, TriStatus } from '../types'
import { Field, NumberField, PageHeader, Sheet, StatusPill, StatusSelect, YesNo } from '../ui'
import { GeneralNav, PlanningNav, SectionTabs } from './DayPlan'

export function KapdaPage({ part }: { part: 'overview' | 'prep' }) {
  if (part === 'overview') return <ClothesOverview />
  return <ClothesEditor />
}

function ClothesOverview() {
  const { data } = usePlanner()
  const given = data.kapda.filter((row) => row.given)
  const waiting = data.kapda.filter((row) => !row.given)
  return (
    <>
      <PageHeader hindi="कपड़ा" english="Clothes" />
      <PlanningNav current="clothes" />
      <SectionTabs base="general/clothes" part="overview" />
      <section className="panel">
        <h2>Given and not given</h2>
        <GarmentList title={`Given · ${given.length}`} rows={given} people={data.people} />
        <GarmentList title={`Not given · ${waiting.length}`} rows={waiting} people={data.people} />
      </section>
    </>
  )
}

function GarmentList({ title, rows, people }: { title: string; rows: KapdaItem[]; people: Person[] }) {
  return (
    <details className="sub-fold">
      <summary>{title}</summary>
      {rows.length === 0 ? <p className="note">None.</p> : null}
      {rows.map((row) => (
        <div className="stay-person" key={row.id}>
          <strong>
            {row.garment || 'Garment'}
            {row.quantity != null ? ` × ${row.quantity}` : ''}
          </strong>
          <div className="sub">{clothesLine(people, row)}</div>
        </div>
      ))}
    </details>
  )
}

function ClothesEditor() {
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
      <PageHeader hindi="कपड़ा" english="Clothes · Preparation" />
      <GeneralNav current="clothes" />
      <SectionTabs base="general/clothes" part="prep" />
      <section className="panel">
        <div className="panel-bar">
          <h2>{openCount} still to buy</h2>
          <button
            type="button"
            className="btn tiny"
            onClick={() =>
              setEditing({ id: uid('kapda'), personId: null, memberId: '', personName: '', garment: 'Saree', quantity: 1, status: 'not-done', given: false, notes: '' })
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
        {garments.slice(1).map(name => {
          const items = visible.filter(row => row.garment === name)
          if (!items.length) return null
          return <details className="sub-fold" key={name + garment + status} open={garment !== 'All'}>
            <summary>{name || 'Garment'} · {items.length}</summary>
            {items.map((row) => (
          <div className="row" key={row.id}>
            <div className="row-main">
              <h3>
                {row.garment || 'Garment'}
                {row.quantity != null ? ` × ${row.quantity}` : ''}
              </h3>
              <div className="sub">
                {clothesLine(data.people, row)}
                {row.notes ? ` · ${row.notes}` : ''}
              </div>
            </div>
            <div className="row-actions">
              <button
                type="button"
                className={`pill ${row.given ? 'yes' : 'no'}`}
                onClick={() =>
                  update((draft) => {
                    const item = draft.kapda.find((entry) => entry.id === row.id)
                    if (item) item.given = !item.given
                  })
                }
              >
                {row.given ? 'Given' : 'Not given'}
              </button>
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
                onClick={() =>
                  update((draft) => {
                    const current = draft.kapda.find((entry) => entry.id === row.id)
                    draft.kapda = draft.kapda.filter((entry) => entry.id !== row.id)
                    if (!current?.memberId || !current.garment) return
                    const person = draft.people.find((entry) => entry.id === current.personId)
                    const member = person?.members.find((entry) => entry.id === current.memberId)
                    if (member) member.clothes = member.clothes.filter((name) => name !== current.garment)
                  })
                }
              >
                Remove
              </button>
            </div>
          </div>
        ))}
          </details>
        })}
      </section>
      {editing ? (
        <KapdaSheet
          item={editing}
          people={data.people}
          usedGarments={data.kapda.map((row) => row.garment)}
          onClose={() => setEditing(null)}
          onSave={(item) => {
            if (!item.personId || !item.memberId) {
              window.alert('Choose a person. Clothes are kept for named people.')
              return
            }
            update((draft) => {
              const person = draft.people.find((row) => row.id === item.personId)
              const member = person?.members.find((row) => row.id === item.memberId)
              if (!member) return
              const previous = draft.kapda.find((row) => row.id === item.id)
              if (previous?.memberId && (previous.memberId !== item.memberId || previous.garment !== item.garment)) {
                const oldPerson = draft.people.find((row) => row.id === previous.personId)
                const oldMember = oldPerson?.members.find((row) => row.id === previous.memberId)
                if (oldMember) oldMember.clothes = oldMember.clothes.filter((name) => name !== previous.garment)
              }
              if (!member.clothes.includes(item.garment)) member.clothes = [...member.clothes, item.garment]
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

function clothesLine(people: Person[], row: KapdaItem): string {
  const who = assignmentLabel(people, row.personId, row.memberId, row.personName)
  return [who.family, who.person].filter(Boolean).join(' · ') || 'No family chosen'
}

function KapdaSheet({
  item,
  people,
  usedGarments,
  onClose,
  onSave,
}: {
  item: KapdaItem
  people: Person[]
  usedGarments: string[]
  onClose: () => void
  onSave: (item: KapdaItem) => void
}) {
  const [draft, setDraft] = useState(item)
  const [addingType, setAddingType] = useState(false)
  const [newType, setNewType] = useState('')
  const [group, setGroup] = useState(people.find((person) => person.id === item.personId)?.group.trim() ?? '')
  const groups = guestGroups(people)
  const inGroup = peopleInGroup(people, group)
  const garments = garmentChoices(usedGarments, draft.garment)

  function chooseGroup(next: string) {
    setGroup(next)
    const still = peopleInGroup(people, next).some((row) => row.member.id === draft.memberId)
    if (still) return
    setDraft({ ...draft, personId: null, memberId: '', personName: '' })
  }

  function choosePerson(memberId: string) {
    const row = inGroup.find((entry) => entry.member.id === memberId)
    setDraft({
      ...draft,
      personId: row?.personId ?? null,
      memberId,
      personName: row?.member.name ?? '',
    })
  }

  function useNewType() {
    const garment = newType.trim()
    if (!garment) return
    setDraft({ ...draft, garment })
    setNewType('')
    setAddingType(false)
  }

  return (
    <Sheet title="Clothes" onClose={onClose}>
      <label className="field">
        <span>Garment</span>
        <select
          className="bare"
          value={garments.includes(draft.garment) ? draft.garment : ''}
          onChange={(event) => {
            if (event.target.value === '__add') {
              setAddingType(true)
              return
            }
            setAddingType(false)
            setDraft({ ...draft, garment: event.target.value })
          }}
        >
          <option value="">Choose a garment</option>
          {garments.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
          <option value="__add">Add another garment type…</option>
        </select>
      </label>
      {addingType ? (
        <div className="grid-2">
          <Field label="New garment type" value={newType} onChange={setNewType} />
          <div className="field">
            <span>&nbsp;</span>
            <button type="button" className="btn tiny" onClick={useNewType}>
              Use this type
            </button>
          </div>
        </div>
      ) : null}
      <NumberField label="Quantity" value={draft.quantity} onChange={(quantity) => setDraft({ ...draft, quantity })} />
      <label className="field">
        <span>Group</span>
        <select className="bare" value={group} onChange={(event) => chooseGroup(event.target.value)}>
          <option value="">Choose a group</option>
          {groups.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>Person</span>
        <select className="bare" value={draft.memberId} onChange={(event) => choosePerson(event.target.value)} disabled={!group}>
          <option value="">{group ? (inGroup.length ? 'Choose a person' : 'No named people in this group') : 'Choose a group first'}</option>
          {inGroup.map((row) => (
            <option key={row.member.id} value={row.member.id}>
              {row.member.name}
            </option>
          ))}
        </select>
        {group && inGroup.length === 0 ? <small className="hint">This group has no named people on the guest list.</small> : null}
      </label>
      <div className="field">
        <span>Given</span>
        <YesNo value={draft.given === true} onChange={(given) => setDraft({ ...draft, given })} yes="Given" no="Not given" />
      </div>
      <label className="field">
        <span>Purchase</span>
        <StatusSelect value={draft.status} onChange={(status) => setDraft({ ...draft, status })} />
      </label>
      <Field label="Notes" textarea value={draft.notes} onChange={(notes) => setDraft({ ...draft, notes })} />
      <button type="button" className="btn" onClick={() => draft.garment.trim() && onSave({ ...draft, garment: draft.garment.trim(), memberId: draft.memberId, personName: draft.personName })}>
        Save
      </button>
    </Sheet>
  )
}
