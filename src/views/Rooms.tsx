import { useState } from 'react'
import { KIND_LABEL, formatDate, guestGroups, peopleInGroup, stayKey, uid } from '../format'
import { usePlanner } from '../store'
import type { Person, Room, RoomStay } from '../types'
import { Field, PageHeader, Sheet } from '../ui'
import { DayPlan, GeneralNav } from './DayPlan'

export function RoomsPage() {
  const { data, update } = usePlanner()
  const [editing, setEditing] = useState<Room | null>(null)

  return (
    <>
      <PageHeader
        hindi="ठहराव"
        english="Accommodation"
        lede="Choose a group, then tick the people for this room. Someone already in one room is left off Add someone on the other rooms. Planned beds are people already assigned whose stay covers that day. Actual beds are those people marked Arrived. A room is not assigned unless you choose one."
      />
      <GeneralNav current="rooms" />
      <DayPlan mode="stay" />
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
                return (
                  <div className="sub" key={stayKey(stay)}>
                    <strong>{member ? `${member.name} · ${person?.name}` : person?.name ?? 'Removed from the list'}</strong>
                    {' · '}
                    {travelLine(member)}
                    {member ? (member.arrived ? ' · arrived' : ' · not arrived') : ''}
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
          rooms={data.rooms}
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
  rooms,
  onClose,
  onSave,
}: {
  room: Room
  people: Person[]
  rooms: Room[]
  onClose: () => void
  onSave: (room: Room) => void
}) {
  const [draft, setDraft] = useState(room)
  const [group, setGroup] = useState('')
  const [picked, setPicked] = useState<string[]>([])
  const groups = guestGroups(people)
  const inGroup = peopleInGroup(people, group)
  const taken = new Set(draft.stays.map((stay) => stay.memberId).filter(Boolean))
  const assignedElsewhere = new Set<string>()
  for (const other of rooms) {
    if (other.id === room.id) continue
    for (const stay of other.stays) {
      if (stay.memberId) assignedElsewhere.add(stay.memberId)
    }
  }
  const nameChoices = inGroup.filter((row) => !taken.has(row.member.id) && !assignedElsewhere.has(row.member.id))

  function patchStay(key: string, patch: Partial<RoomStay>) {
    setDraft({
      ...draft,
      stays: draft.stays.map((row) => (stayKey(row) === key ? { ...row, ...patch } : row)),
    })
  }

  function togglePerson(memberId: string) {
    setPicked((current) => (current.includes(memberId) ? current.filter((id) => id !== memberId) : [...current, memberId]))
  }

  function addStay() {
    const chosen = nameChoices.filter((row) => picked.includes(row.member.id))
    if (!chosen.length) return
    setDraft({
      ...draft,
      stays: [...draft.stays, ...chosen.map((row) => ({ personId: row.personId, memberId: row.member.id, from: '', to: '' }))],
    })
    setPicked([])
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
                  {person.members
                    .filter((row) => row.id === stay.memberId || (!assignedElsewhere.has(row.id) && !draft.stays.some((other) => other.memberId === row.id && stayKey(other) !== key)))
                    .map((row) => (
                      <option key={row.id} value={row.id}>
                        {row.name}
                      </option>
                    ))}
                </select>
              </label>
            ) : null}
            <div className="sub">{travelLine(member)}. Change the dates on the guest list.</div>
            <button type="button" className="btn ghost tiny" onClick={() => setDraft({ ...draft, stays: draft.stays.filter((row) => stayKey(row) !== key) })}>
              Remove from room
            </button>
          </div>
        )
      })}
      <h3>Add someone</h3>
      <label className="field">
        <span>Group</span>
        <select
          className="bare"
          value={group}
          onChange={(event) => {
            setGroup(event.target.value)
            setPicked([])
          }}
        >
          <option value="">Choose a group</option>
          {groups.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <div className="field">
        <span>People</span>
        {!group ? <small className="hint">Choose a group first.</small> : null}
        {group && inGroup.length === 0 ? <small className="hint">This group has no named people on the guest list.</small> : null}
        {group && inGroup.length > 0 && nameChoices.length === 0 ? (
          <small className="hint">
            {inGroup.some((row) => assignedElsewhere.has(row.member.id))
              ? 'Everyone in this group already has a room.'
              : 'Everyone in this group is already in this room.'}
          </small>
        ) : null}
        {nameChoices.length > 0 ? (
          <div className="person-picks" role="group" aria-label="People in this group">
            {nameChoices.map((row) => (
              <label className="checkline" key={row.member.id}>
                <input type="checkbox" checked={picked.includes(row.member.id)} onChange={() => togglePerson(row.member.id)} />
                <span>{row.member.name}</span>
              </label>
            ))}
          </div>
        ) : null}
        {group && inGroup.some((row) => assignedElsewhere.has(row.member.id)) ? (
          <small className="hint">People already in another room are not listed. Remove them from that room to choose them again.</small>
        ) : null}
      </div>
      <button type="button" className="btn ghost tiny" disabled={picked.length === 0} onClick={addStay}>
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

function travelLine(member: { arrival?: string; departure?: string } | undefined): string {
  if (!member || (!member.arrival && !member.departure)) return 'No arrival or departure yet'
  const from = member.arrival ? formatDate(member.arrival, true) : '…'
  const to = member.departure ? formatDate(member.departure, true) : '…'
  return `${from} – ${to}`
}
