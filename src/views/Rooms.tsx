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
        lede="Eleven rooms across H. No. 82 and H. No. 83. Assign named people from the guest list. A group such as Vasant Kunj can list each man, woman, and child, and those names appear here. The dates shown are the functions that household is marked for. You can set different stay dates on the room."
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
  const [find, setFind] = useState('')
  const taken = new Set(draft.stays.map((stay) => stay.memberId).filter(Boolean))
  const choices = people.flatMap((person) =>
    person.members.map((member) => ({
      memberId: member.id,
      personId: person.id,
      label: member.name,
      sub: `${KIND_LABEL[member.kind]} · ${person.name}${person.group ? ` · ${person.group}` : ''}`,
    })),
  )
  const q = find.trim().toLowerCase()
  const matches = choices.filter((choice) => !taken.has(choice.memberId)).filter((choice) => `${choice.label} ${choice.sub}`.toLowerCase().includes(q)).slice(0, 12)
  const anyNames = choices.length > 0

  function patchStay(key: string, patch: Partial<RoomStay>) {
    setDraft({
      ...draft,
      stays: draft.stays.map((row) => (stayKey(row) === key ? { ...row, ...patch } : row)),
    })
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
            <strong>{member ? member.name : person?.name ?? 'Removed from the list'}</strong>
            <div className="sub">
              {member ? `${KIND_LABEL[member.kind]} · ${person?.name}` : 'Household, assigned before names were added'}
            </div>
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
      <Field label="Add a person" value={find} onChange={setFind} hint="Search named people, then tap a name." />
      <div className="picker">
        {!anyNames ? (
          <div className="empty">Add each person's name on the guest list. A group such as “Vasant Kunj, 3 men, 2 women, 1 boy” can then be assigned one by one.</div>
        ) : null}
        {anyNames && matches.length === 0 ? <div className="empty">No matching names left to add.</div> : null}
        {matches.map((choice) => (
          <button
            type="button"
            key={choice.memberId}
            onClick={() => {
              setDraft({ ...draft, stays: [...draft.stays, { personId: choice.personId, memberId: choice.memberId, from: '', to: '' }] })
              setFind('')
            }}
          >
            {choice.label}
            <span className="sub"> · {choice.sub}</span>
          </button>
        ))}
      </div>
      <div className="btn-row">
        <button type="button" className="btn" onClick={() => onSave(draft)}>
          Save room
        </button>
      </div>
    </Sheet>
  )
}
