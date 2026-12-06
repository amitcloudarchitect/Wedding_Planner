import { useState } from 'react'
import { stayDates } from '../derive'
import { formatDate, uid } from '../format'
import { usePlanner } from '../store'
import type { Room } from '../types'
import { Field, PageHeader, Sheet } from '../ui'

export function RoomsPage() {
  const { data, update } = usePlanner()
  const [editing, setEditing] = useState<Room | null>(null)

  return (
    <>
      <PageHeader
        hindi="ठहराव"
        english="Rooms"
        lede="Eleven rooms across H. No. 82 and H. No. 83. Assign people from the guest list. The dates shown are the functions they are marked for. You can set different stay dates on the room."
      />
      <section className="panel">
        <div className="panel-bar">
          <h2>{data.rooms.length} rooms</h2>
          <button
            type="button"
            className="btn tiny"
            onClick={() => setEditing({ id: uid('room'), code: '', name: '', notes: '', stays: [] })}
          >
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
                const dates = person ? stayDates(person, data) : []
                const override = stay.from || stay.to
                return (
                  <div className="sub" key={stay.personId}>
                    <strong>{person?.name ?? 'Removed from the list'}</strong>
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
          data={data}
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
  data,
  onClose,
  onSave,
}: {
  room: Room
  people: { id: string; name: string; group: string }[]
  data: Parameters<typeof stayDates>[1]
  onClose: () => void
  onSave: (room: Room) => void
}) {
  const [draft, setDraft] = useState(room)
  const [find, setFind] = useState('')
  const taken = new Set(draft.stays.map((stay) => stay.personId))
  const matches = people
    .filter((person) => !taken.has(person.id))
    .filter((person) => `${person.name} ${person.group}`.toLowerCase().includes(find.trim().toLowerCase()))
    .slice(0, 12)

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
        const full = data.people.find((row) => row.id === stay.personId)
        const dates = full ? stayDates(full, data) : []
        return (
          <div className="stay" key={stay.personId}>
            <strong>{person?.name ?? 'Removed from the list'}</strong>
            <div className="sub">
              From their functions: {dates.length ? dates.map((date) => formatDate(date, true)).join(', ') : 'none marked'}
            </div>
            <div className="grid-2">
              <Field
                label="Stay from"
                type="date"
                value={stay.from}
                onChange={(from) =>
                  setDraft({ ...draft, stays: draft.stays.map((row) => (row.personId === stay.personId ? { ...row, from } : row)) })
                }
              />
              <Field
                label="Stay to"
                type="date"
                value={stay.to}
                onChange={(to) =>
                  setDraft({ ...draft, stays: draft.stays.map((row) => (row.personId === stay.personId ? { ...row, to } : row)) })
                }
              />
            </div>
            <button
              type="button"
              className="btn ghost tiny"
              onClick={() => setDraft({ ...draft, stays: draft.stays.filter((row) => row.personId !== stay.personId) })}
            >
              Remove from room
            </button>
          </div>
        )
      })}
      <Field label="Add a person" value={find} onChange={setFind} hint="Search the guest list, then tap a name." />
      <div className="picker">
        {matches.length === 0 ? <div className="empty">No matching names left to add.</div> : null}
        {matches.map((person) => (
          <button
            type="button"
            key={person.id}
            onClick={() => {
              setDraft({ ...draft, stays: [...draft.stays, { personId: person.id, from: '', to: '' }] })
              setFind('')
            }}
          >
            {person.name}
            <span className="sub"> · {person.group}</span>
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
