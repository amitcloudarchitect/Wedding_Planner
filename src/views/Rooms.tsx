import { useState } from 'react'
import { assignedGuests, presentGuests, travelSpan } from '../derive'
import { KIND_LABEL, formatDate, guestGroups, peopleInGroup, stayKey, uid } from '../format'
import { usePlanner } from '../store'
import type { Person, Room, RoomStay } from '../types'
import { Field, PageHeader, Sheet } from '../ui'
import { GeneralNav } from './DayPlan'

export function RoomsPage() {
  const { data, update } = usePlanner()
  const [editing, setEditing] = useState<Room | null>(null)
  const [openRooms, setOpenRooms] = useState<Record<string, boolean>>({})

  return (
    <>
      <PageHeader
        hindi="ठहराव"
        english="Accommodation"
        lede="Open a date, then a room, to see who is staying. Choose a group and tick the people for one room. Someone already in another room is left off that list. Planned beds follow the stay. Actual beds count only people marked Arrived."
      />
      <GeneralNav current="rooms" />
      <StayDays />
      <section className="panel">
        <div className="panel-bar">
          <h2>{data.rooms.length} rooms</h2>
          <button type="button" className="btn tiny" onClick={() => setEditing({ id: uid('room'), code: '', name: '', notes: '', stays: [] })}>
            Add a room
          </button>
        </div>
        {data.rooms.map((room) => {
          const open = openRooms[room.id] === true
          return (
            <article className="room-block" key={room.id}>
              <div className="room-row">
                <button type="button" className="fold-heading room" aria-expanded={open} onClick={() => setOpenRooms((current) => ({ ...current, [room.id]: !open }))}>
                  <span>
                    {roomLabel(room)}
                    <span className="fold-meta">{room.stays.length === 0 ? 'Empty' : room.stays.length === 1 ? '1 person' : `${room.stays.length} people`}</span>
                  </span>
                  <span className="fold-chev" aria-hidden="true">
                    {open ? '▾' : '▸'}
                  </span>
                </button>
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
              </div>
              {open ? (
                <div className="room-people">
                  {room.notes ? <div className="sub">{room.notes}</div> : null}
                  {room.stays.length === 0 ? <div className="sub">No one assigned yet.</div> : null}
                  {room.stays.map((stay) => {
                    const person = data.people.find((row) => row.id === stay.personId)
                    const member = person?.members.find((row) => row.id === stay.memberId)
                    return (
                      <div className="stay-person" key={stayKey(stay)}>
                        <strong>{member ? `${member.name} · ${person?.name}` : person?.name ?? 'Removed from the list'}</strong>
                        <div className="sub">
                          {travelLine(member)}
                          {member ? (member.arrived ? ' · arrived' : ' · not arrived') : ''}
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : null}
            </article>
          )
        })}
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

function StayDays() {
  const { data } = usePlanner()
  const guests = presentGuests(data)
  const dated = guests.filter((guest) => guest.arrival || guest.departure)
  const days = travelSpan(guests)
  const [openDates, setOpenDates] = useState<Record<string, boolean>>({})
  const [openRooms, setOpenRooms] = useState<Record<string, boolean>>({})

  return (
    <section className="panel">
      <h2>Who is staying</h2>
      <p className="note">Planned follows arrival and departure. Actual counts only people marked Arrived. Occupied beds are people who already have a room.</p>
      {dated.length === 0 ? (
        <p className="note">Add an arrival date and a departure date on each guest, then mark Arrived when they are here.</p>
      ) : (
        <p className="note">
          {dated.length} {dated.length === 1 ? 'guest has' : 'guests have'} travel dates
          {guests.length > dated.length ? `. ${guests.length - dated.length} named ${guests.length - dated.length === 1 ? 'person still needs' : 'people still need'} dates.` : '.'}
        </p>
      )}
      {days.map((date, index) => {
        const open = openDates[date] ?? index === 0
        const planned = assignedGuests(data, date, false)
        const actual = assignedGuests(data, date, true)
        return (
          <div className="fold-block" key={date}>
            <button
              type="button"
              className="fold-heading"
              aria-expanded={open}
              onClick={() => setOpenDates((current) => ({ ...current, [date]: !open }))}
            >
              <span>{formatDate(date)}</span>
              <span className="fold-side">
                <span className="fold-meta">
                  {planned.length} planned · {actual.length} actual
                </span>
                <span className="fold-chev" aria-hidden="true">
                  {open ? '▾' : '▸'}
                </span>
              </span>
            </button>
            {open ? (
              <div className="fold-body">
                <div className="sub">Planned: {bedCount(planned.length)}</div>
                <div className="sub">Actual: {bedCount(actual.length)}</div>
                {data.rooms.map((room) => {
                  const key = `${date}:${room.id}`
                  const roomOpen = openRooms[key] === true
                  const staying = room.stays.filter((stay) => coversDate(data.people, stay, date))
                  return (
                    <div key={room.id}>
                      <button
                        type="button"
                        className="fold-heading room"
                        aria-expanded={roomOpen}
                        onClick={() => setOpenRooms((current) => ({ ...current, [key]: !roomOpen }))}
                      >
                        <span>
                          {roomLabel(room)}
                          <span className="fold-meta">{staying.length === 1 ? '1 person' : `${staying.length} people`}</span>
                        </span>
                        <span className="fold-chev" aria-hidden="true">
                          {roomOpen ? '▾' : '▸'}
                        </span>
                      </button>
                      {roomOpen ? (
                        <div className="room-people">
                          {staying.length === 0 ? <div className="sub">No one in this room that day.</div> : null}
                          {staying.map((stay) => {
                            const person = data.people.find((row) => row.id === stay.personId)
                            const member = person?.members.find((row) => row.id === stay.memberId)
                            return (
                              <div className="stay-person" key={stayKey(stay)}>
                                <strong>{member ? `${member.name} · ${person?.name}` : person?.name ?? 'Removed from the list'}</strong>
                                <div className="sub">
                                  {travelLine(member)}
                                  {member ? (member.arrived ? ' · arrived' : ' · not arrived') : ''}
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      ) : null}
                    </div>
                  )
                })}
              </div>
            ) : null}
          </div>
        )
      })}
    </section>
  )
}

function coversDate(people: Person[], stay: RoomStay, date: string): boolean {
  const person = people.find((row) => row.id === stay.personId)
  const member = person?.members.find((row) => row.id === stay.memberId)
  if (!member || (!member.arrival && !member.departure)) return false
  if (member.arrival && date < member.arrival) return false
  if (member.departure && date > member.departure) return false
  return true
}

function bedCount(count: number): string {
  if (count === 0) return '0 occupied beds'
  if (count === 1) return '1 occupied bed'
  return `${count} occupied beds`
}

function roomLabel(room: Room): string {
  return `${room.code ? `${room.code} · ` : ''}${room.name || 'Untitled room'}`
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
