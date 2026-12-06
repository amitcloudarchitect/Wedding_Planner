import { useState } from 'react'
import { stayDates } from '../derive'
import { KIND_LABEL, formatDate, stayKey, uid } from '../format'
import { usePlanner } from '../store'
import type { Person, Room, RoomStay } from '../types'
import { Field, PageHeader, Sheet } from '../ui'

export function RoomsPage() {
  const { data, update } = usePlanner()
  const [editing, setEditing] = useState<Room | null>(null)

  return (
    <>
      <PageHeader
        hindi="ठहराव"
        english="Accommodation"
        lede="Choose a family from the guest list, then the person’s name in that family. A room does not list only the family once those names exist. Stay dates follow the functions that household is marked for, and you can set different dates on the room."
      />
      <section className="panel">
        <div className="panel-bar">
          <h2>{data.rooms.length} rooms</h2>
          <button type="button" className="btn tiny" onClick={() => setEditing({ id: uid('room'), code: '', name: '', notes: '', stays: [] })}>
            Add a room
          </button>
        </div>
        {data.rooms.map((room) => (
          <article className="person-card" key={room.id}>
            <div>
              <h3>
                {room.code ? `${room.code} · ` : ''}
                {room.name || 'Untitled room'}
              </h3>
              {room.notes ? <div className="sub">{room.notes}</div> : null}
              {room.stays.length === 0 ? <div className="sub">No one assigned yet.</div> : null}
              {room.stays.map((stay) => {
                const person = data.people.find((row) => row.id === stay.personId)
                const member = person?.members.find((row) => row.id === stay.memberId)
                const dates = person ? stayDates(person, data) : []
                const override = stay.from || stay.to
                return (
                  <div className="sub" key={stayKey(stay)}>
                    <strong>{member ? `${member.name} · ${person?.name}` : person?.name ?? 'Removed from the list'}</strong>
                    {' · '}
                    {override
                      ? `Staying ${stay.from ? formatDate(stay.from, true) : '…'} – ${stay.to ? formatDate(stay.to, true) : '…'}`
                      : dates.length
                        ? dates.map((date) => formatDate(date, true)).join(' · ')
                        : 'No function dates yet'}
                  </div>
                )
              })}
            </div>
            <div className="row-actions">
              <button type="button" className="btn ghost tiny" onClick={() => setEditing(structuredClone(room))}>
                Edit
              </button>
              <button
                type="button"
                className="btn ghost tiny"
                onClick={() => {
                  if (window.confirm(`Remove ${room.name || room.code}?`)) {
                    update((draft) => (draft.rooms = draft.rooms.filter((row) => row.id !== room.id)))
                  }
                }}
              >
                Remove
              </button>
            </div>
          </article>
        ))}
      </section>
      {editing ? (
        <RoomSheet
          room={editing}
          people={data.people}
          onClose={() => setEditing(null)}
          onSave={(room) => {
            update((draft) => {
              const index = draft.rooms.findIndex((row) => row.id === room.id)
              if (index >= 0) draft.rooms[index] = room
              else draft.rooms.push(room)
            })
            setEditing(null)
          }}
        />
      ) : null}
    </>
  )
}

function RoomSheet({
  room,
  people,
  onClose,
  onSave,
}: {
  room: Room
  people: Person[]
  onClose: () => void
  onSave: (room: Room) => void
}) {
  const { data } = usePlanner()
  const [draft, setDraft] = useState(room)
  const [familyId, setFamilyId] = useState('')
  const [memberId, setMemberId] = useState('')
  const families = [...people].sort((a, b) => a.name.localeCompare(b.name))
  const family = families.find((person) => person.id === familyId)
  const taken = new Set(draft.stays.map((stay) => stay.memberId).filter(Boolean))
  const nameChoices = (family?.members ?? []).filter((member) => !taken.has(member.id))

  function patchStay(key: string, patch: Partial<RoomStay>) {
    setDraft({
      ...draft,
      stays: draft.stays.map((row) => (stayKey(row) === key ? { ...row, ...patch } : row)),
    })
  }

  function addStay() {
    if (!family || !memberId) return
    if (!family.members.some((member) => member.id === memberId)) return
    setDraft({ ...draft, stays: [...draft.stays, { personId: family.id, memberId, from: '', to: '' }] })
    setMemberId('')
  }

  function saveRoom() {
    const missing = draft.stays.filter((stay) => {
      const person = people.find((row) => row.id === stay.personId)
      return person != null && person.members.length > 0 && !stay.memberId
    })
    if (missing.length) {
      const names = missing
        .map((stay) => people.find((row) => row.id === stay.personId)?.name)
        .filter(Boolean)
        .join(', ')
      window.alert(`Choose a person for ${names}. A room cannot list only the family once names exist.`)
      return
    }
    onSave(draft)
  }

  return (
    <Sheet title={draft.code || 'Room'} onClose={onClose}>
      <div className="grid-2">
        <Field label="Code" value={draft.code} onChange={(code) => setDraft({ ...draft, code })} />
        <Field label="Name" value={draft.name} onChange={(name) => setDraft({ ...draft, name })} />
      </div>
      <Field label="Notes" textarea value={draft.notes} onChange={(notes) => setDraft({ ...draft, notes })} />
      <h3>Who is staying</h3>
      {draft.stays.map((stay) => {
        const person = people.find((row) => row.id === stay.personId)
        const member = person?.members.find((row) => row.id === stay.memberId)
        const dates = person ? stayDates(person, data) : []
        const key = stayKey(stay)
        return (
          <div className="stay" key={key}>
            <strong>{member ? `${member.name} · ${person?.name}` : person?.name ?? 'Removed from the list'}</strong>
            <div className="sub">{member ? KIND_LABEL[member.kind] : person && person.members.length ? 'Choose this person’s name below.' : 'Add names for this family on the guest list.'}</div>
            {person && person.members.length > 0 ? (
              <label className="field">
                <span>Name</span>
                <select className="bare" value={stay.memberId} onChange={(event) => patchStay(key, { memberId: event.target.value })}>
                  <option value="">Choose a person</option>
                  {person.members.map((row) => (
                    <option key={row.id} value={row.id}>
                      {row.name}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
            <div className="sub">From their functions: {dates.length ? dates.map((date) => formatDate(date, true)).join(', ') : 'none marked'}</div>
            <div className="grid-2">
              <Field label="Stay from" type="date" value={stay.from} onChange={(from) => patchStay(key, { from })} />
              <Field label="Stay to" type="date" value={stay.to} onChange={(to) => patchStay(key, { to })} />
            </div>
            <button type="button" className="btn ghost tiny" onClick={() => setDraft({ ...draft, stays: draft.stays.filter((row) => stayKey(row) !== key) })}>
              Remove from room
            </button>
          </div>
        )
      })}
      <h3>Add someone</h3>
      <label className="field">
        <span>Family Name</span>
        <select
          className="bare"
          value={familyId}
          onChange={(event) => {
            setFamilyId(event.target.value)
            setMemberId('')
          }}
        >
          <option value="">Choose a family</option>
          {families.map((person) => (
            <option key={person.id} value={person.id}>
              {person.name}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>Name</span>
        <select className="bare" value={memberId} onChange={(event) => setMemberId(event.target.value)} disabled={!family}>
          <option value="">{family ? (nameChoices.length ? 'Choose a person' : family.members.length ? 'Everyone named here is already in this room' : 'No names in this family yet') : 'Choose a family first'}</option>
          {nameChoices.map((member) => (
            <option key={member.id} value={member.id}>
              {member.name}
            </option>
          ))}
        </select>
        {family && family.members.length === 0 ? <small className="hint">Add each person’s name on the guest list. The room uses those names, not only the family.</small> : null}
      </label>
      <button type="button" className="btn ghost tiny" disabled={!memberId} onClick={addStay}>
        Add to this room
      </button>
      <div className="btn-row">
        <button type="button" className="btn" onClick={saveRoom}>
          Save room
        </button>
      </div>
    </Sheet>
  )
}
