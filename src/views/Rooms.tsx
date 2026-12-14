import { Crew } from './Crew'
import { reservation, spaceUses, roomUses, roomCrew, teamCount, useOn } from '../spaces'
import { Spaces } from './Spaces'
import { useState } from 'react'
import { dailyPlan, eachDate, planningEnd, assignRoom, presentGuests, travelSpan } from '../derive'
import { KIND_LABEL, formatDate, guestGroups, peopleInGroup, stayKey, uid } from '../format'
import { usePlanner } from '../store'
import type { Person, Room, RoomStay } from '../types'
import { Field, PageHeader, Sheet } from '../ui'
import { GeneralNav, PlanningNav, SectionTabs } from './DayPlan'

export function RoomsPage({ part }: { part: 'overview' | 'prep' }) {
  if (part === 'overview') return <RoomsOverview />
  return <RoomsEditor />
}

function RoomsOverview() {
  return (
    <>
      <PageHeader hindi="ठहराव" english="Accommodation" />
      <PlanningNav current="rooms" />
      <SectionTabs base="general/rooms" part="overview" />
      <RoomDashboard />
      <Crew />
      <StayDays />
    </>
  )
}

function RoomsEditor() {
  const { data, update } = usePlanner()
  const [editing, setEditing] = useState<Room | null>(null)
  const [openRooms, setOpenRooms] = useState<Record<string, boolean>>({})

  const [view, setView] = useState<'pending' | 'assigned' | 'rooms'>('pending')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState('')
  const [destination, setDestination] = useState('')
  const [notice, setNotice] = useState('')
  const roomByGuest = new Map(data.rooms.flatMap((room) =>
    room.stays.map((stay) => [stay.memberId, room] as const)))
  const guests = data.people.flatMap((person) => person.members
    .filter((member) => member.name.trim() && member.accommodationRequired !== false)
    .map((member) => ({
      member, group: person.group.trim() || 'No group', room: roomByGuest.get(member.id),
    })))
  const conflicts = new Map(guests.flatMap(({ member, room }) => {
    const use = room && reservation(data, room.id, member)
    return use ? [[member.id, use] as const] : []
  }))
  const pending = guests.filter((guest) => !guest.room || conflicts.has(guest.member.id)).length
  const assigned = guests.length - pending
  const current = guests.find((guest) => guest.member.id === selected)
  const target = data.rooms.find((room) => room.id === destination)
  const q = query.trim().toLowerCase()
  const groups = new Map<string, typeof guests>()
  for (const guest of guests) {
    if (Boolean(guest.room && !conflicts.has(guest.member.id)) !== (view === 'assigned')) continue
    const label = guest.room ? roomLabel(guest.room) : ''
    if (!`${guest.member.name} ${guest.group} ${label}`.toLowerCase().includes(q)) continue
    const rows = groups.get(guest.group) ?? []
    rows.push(guest)
    groups.set(guest.group, rows)
  }

  function chooseRoom(memberId: string) {
    setDestination('')
    setSelected(memberId)
  }

  function confirmRoom() {
    if (!current || !target || reservation(data, target.id, current.member) || target.id === current.room?.id) return
    update((plan) => assignRoom(plan, current.member.id, target.id))
    setNotice(`${current.member.name} ${current.room ? 'moved' : 'assigned'} to ${roomLabel(target)}.`)
    setSelected('')
  }

  return (
    <>
      <PageHeader hindi="ठहराव" english="Accommodation · Preparation" />
      <GeneralNav current="rooms" />
      <SectionTabs base="general/rooms" part="prep" />
      <Crew editable />
      <Spaces />
      <section className="panel room-work">
        <div aria-live="polite">
          <h2>{!guests.length ? 'No accommodation requested' : pending
            ? `${pending} ${pending === 1 ? 'person needs' : 'people need'} a room`
            : 'All wedding guests have rooms'}</h2>
          <p className="note">{assigned} of {guests.length} wedding guests assigned · Helpers tracked separately</p>
          <span className="guest-track"><i style={{ width: `${100 * assigned / Math.max(guests.length, 1)}%` }} /></span>
        </div>
        {!!conflicts.size && <p className="room-notice">{pending - conflicts.size} unassigned · {conflicts.size} need a move because their room is reserved. Open Pending to move them.</p>}
        <div className="room-switch" role="group" aria-label="Room planning">
          {(['pending', 'assigned', 'rooms'] as const).map((tab) => (
            <button key={tab} aria-pressed={view === tab} onClick={() => {
              setView(tab)
              setQuery('')
              setNotice('')
            }}>
              <b>{tab === 'pending' ? pending : tab === 'assigned' ? assigned : data.rooms.length}</b>
              {tab === 'pending' ? 'Pending' : tab === 'assigned' ? 'Assigned' : 'Rooms'}
            </button>
          ))}
        </div>
        {notice && <p className="room-notice" role="status">{notice}</p>}
        {view !== 'rooms' && <>
          <input type="search" className="bare" aria-label="Search guests"
            placeholder={view === 'pending' ? 'Search by name or group' : 'Search by name, group or room'}
            value={query} onChange={(event) => setQuery(event.target.value)} />
          {!data.rooms.length && <button className="btn tiny" onClick={() => setView('rooms')}>Go to Rooms to add a room</button>}
          {!groups.size && <p className="hint">{q ? 'No matches. Try another name or group.' :
            view === 'pending' ? 'No guests are waiting for a room.' : 'No guests assigned yet.'}</p>}
          {[...groups].map(([group, rows]) => (
            <details key={view + group + Boolean(q)} open={!!q || groups.size === 1 || rows.some(({ member }) => conflicts.has(member.id))} className="room-family">
              <summary>{group}<span>{rows.length} {view}</span></summary>
              {rows.map(({ member, room }) => (
                <article className="allocation" key={member.id}>
                  <div>
                    <strong>{member.name}</strong>
                    {room && <div className="room-current">{roomLabel(room)}</div>}
                    {conflicts.has(member.id) && <div className="conflict">Move needed · {conflicts.get(member.id)?.purpose}</div>}
                    <div className="sub">{travelLine(member)}</div>
                  </div>
                  <button className="btn tiny" disabled={!data.rooms.length} onClick={() => chooseRoom(member.id)}>
                    {room ? 'Move' : 'Assign'}
                  </button>
                </article>
              ))}
            </details>
          ))}
          <p className="hint">Includes named guests who need accommodation, even if travel dates are missing. <a href="#/general/guests/prep">Edit guest details</a></p>
        </>}
      </section>
      {current && <Sheet title={current.room ? 'Move guest' : 'Assign a room'} onClose={() => setSelected('')}>
        <h3>{current.member.name} · {current.group}</h3>
        <p className="note">{travelLine(current.member)}</p>
        {current.room && <p>Current room · <strong>{roomLabel(current.room)}</strong></p>}
        <label className="field">
          <span>Destination room</span>
          <select className="bare" value={destination} onChange={(event) => setDestination(event.target.value)}>
            <option value="">Choose a room</option>
            {data.rooms.filter((room) => room.id !== current.room?.id).map((room) => (
              <option key={room.id} disabled={!!reservation(data, room.id, current.member)} value={room.id}>{roomLabel(room)} · {reservation(data, room.id, current.member)?.purpose || (room.stays.length ? `${room.stays.length} assigned` : 'Empty')}</option>
            ))}
          </select>
        </label>
        {current.room && data.rooms.length === 1 && <p className="hint">Add another room under Rooms before moving this guest.</p>}
        {target && <>
          <p className="room-current">{target.stays.length} guest assignments → {target.stays.length + 1} after this change</p>
          {roomCrew(data, target.id).map((team) => <div key={team.id}>{team.role} × {team.count} · {travelLine(team)}</div>)}
          {target.notes && <p className="note">{target.notes}</p>}
          {target.stays.map((stay) => {
            const person = data.people.find((row) => row.id === stay.personId)
            const member = person?.members.find((row) => row.id === stay.memberId)
            return <div className="stay-person" key={stayKey(stay)}>
              <strong>{member?.name || person?.name || 'Unnamed guest'}</strong>
              <div className="sub">{person?.group} · {travelLine(member)}</div>
            </div>
          })}
        </>}
        <button className="btn" disabled={!target || !!reservation(data, target.id, current.member) || target.id === current.room?.id} onClick={confirmRoom}>
          {current.room ? 'Move guest' : 'Assign room'}
        </button>
      </Sheet>}
      {view === 'rooms' && <section className="panel">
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
                    {roomUses(data).filter((use) => use.roomId === room.id).map((use) => (
                      <span key={use.id} className="sub"> · {use.purpose}{use.from && ' from ' + formatDate(use.from, true)}{use.to && ' through ' + formatDate(use.to, true)}</span>
                    ))}
                    <span className="fold-meta">{roomCrew(data, room.id).length
                      ? room.stays.length + ' guests · ' + teamCount(roomCrew(data, room.id)) + ' crew'
                      : room.stays.length === 0 ? 'Empty' : room.stays.length === 1 ? '1 person' : `${room.stays.length} people`}</span>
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
                      if (data.crew?.some((team) => team.roomId === room.id || team.workRoomId === room.id)) {
                        window.alert('Move the helpers or release their workspace under Helpers & crew first.')
                        return
                      }
                      if (window.confirm(`Remove ${room.name || room.code}?`)) {
                        update((draft) => {
                          draft.spaceUses = spaceUses(draft).filter((use) => use.roomId !== room.id)
                          draft.rooms = draft.rooms.filter((row) => row.id !== room.id)
                        })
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
                  {roomCrew(data, room.id).map((team) => <div className="stay-person" key={team.id}>
                    <strong>{team.role} × {team.count}</strong> · {travelLine(team)}
                  </div>)}
                  {room.stays.length === 0 && !roomCrew(data, room.id).length ? <div className="sub">No one assigned yet.</div> : null}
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
                        {member && <button className="btn ghost tiny" onClick={() => chooseRoom(member.id)}>Move</button>}
                      </div>
                    )
                  })}
                </div>
              ) : null}
            </article>
          )
        })}
      </section>}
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

function RoomDashboard() {
  const { data } = usePlanner()
  const [openRows, setOpenRows] = useState<Record<string, boolean>>({})
  const assigned = new Map<string, string>()
  for (const room of data.rooms) {
    for (const stay of room.stays) {
      if (stay.memberId) assigned.set(stay.memberId, room.id)
    }
  }
  const counts = new Map<string, { planned: DashPerson[]; pending: DashPerson[] }>()
  for (const group of guestGroups(data.people)) counts.set(group, { planned: [], pending: [] })
  const seen = new Set<string>()
  for (const person of data.people) {
    const group = person.group.trim() || 'No group'
    for (const member of person.members) {
      if (member.accommodationRequired === false || !member.name.trim() || seen.has(member.id)) continue
      seen.add(member.id)
      const row = counts.get(group) ?? { planned: [], pending: [] }
      const entry = { id: member.id, label: `${member.name} · ${person.name}` }
      if (assigned.has(member.id) && !reservation(data, assigned.get(member.id)!, member)) row.planned.push(entry)
      else row.pending.push(entry)
      counts.set(group, row)
    }
  }
  const groups = [...counts.entries()].filter(([, row]) => row.planned.length > 0 || row.pending.length > 0)
  for (const [, row] of groups) {
    row.planned.sort((a, b) => a.label.localeCompare(b.label))
    row.pending.sort((a, b) => a.label.localeCompare(b.label))
  }
  const total = {
    planned: groups.flatMap(([, row]) => row.planned),
    pending: groups.flatMap(([, row]) => row.pending),
  }
  return (
    <section className="panel">
      <div className="panel-bar">
        <h2>Accommodation status</h2>
        <a className="btn ghost tiny" href="#/general/rooms/prep">Assign guests</a>
      </div>
      <div className="lodging-totals">
        <div><b>{total.planned.length + total.pending.length}</b>Need a bed</div>
        <div><b>{total.planned.length}</b>Assigned</div>
        <div><b>{total.pending.length}</b>Pending</div>
      </div>
      <p className="hint">Wedding guests only. Helpers are listed separately. Open a group to see names.</p>
      <div className="room-dash">
        {groups.map(([name, row]) => (
          <DashRow
            key={name}
            name={name}
            planned={row.planned}
            pending={row.pending}
            open={openRows[name] === true}
            onToggle={() => setOpenRows((current) => ({ ...current, [name]: !current[name] }))}
          />
        ))}
        <DashRow
          name="Total"
          planned={total.planned}
          pending={total.pending}
          total
          open={openRows.Total === true}
          onToggle={() => setOpenRows((current) => ({ ...current, Total: !current.Total }))}
        />
      </div>
    </section>
  )
}

interface DashPerson {
  id: string
  label: string
}

function DashRow({
  name,
  planned,
  pending,
  open,
  total = false,
  onToggle,
}: {
  name: string
  planned: DashPerson[]
  pending: DashPerson[]
  open: boolean
  total?: boolean
  onToggle: () => void
}) {
  return (
    <div className={total ? 'room-dash-block total' : 'room-dash-block'}>
      <button type="button" className="room-dash-row" aria-expanded={open} onClick={onToggle}>
        <span className="room-dash-name">{name}
          <span className="guest-track"><i style={{ width: `${100 * planned.length / Math.max(1, planned.length + pending.length)}%` }} /></span>
        </span>
        <span className="room-dash-count">
          <b>{planned.length}</b> assigned
        </span>
        <span className="room-dash-count">
          <b>{pending.length}</b> pending
        </span>
        <span className="fold-chev" aria-hidden="true">
          {open ? '▾' : '▸'}
        </span>
      </button>
      {open ? (
        <div className="room-people">
          <div className="sub">Has a room</div>
          {planned.length === 0 ? <div className="stay-person">None</div> : null}
          {planned.map((person) => (
            <div className="stay-person" key={person.id}>
              {person.label}
            </div>
          ))}
          <div className="sub">Pending</div>
          {pending.length === 0 ? <div className="stay-person">None</div> : null}
          {pending.map((person) => (
            <div className="stay-person" key={person.id}>
              {person.label}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  )
}

function StayDays() {
  const { data } = usePlanner()
  const days = [...new Set([
    planningEnd,
    ...travelSpan(presentGuests(data).filter((guest) => guest.accommodationRequired)),
    ...(data.crew ?? []).filter((team) => team.overnight).flatMap((team) => eachDate(team.arrival, team.departure)),
  ])].filter((date) => date <= planningEnd).sort()
  const [openDates, setOpenDates] = useState<Record<string, boolean>>({})
  const [openRooms, setOpenRooms] = useState<Record<string, boolean>>({})

  return (
    <details className="panel home-fold"><summary>Who is staying</summary>
      {days.length === 0 ? <p className="note">No stay dates yet.</p> : null}
      {days.map((date, index) => {
        const open = openDates[date] ?? index === 0
        const demand = dailyPlan(data, date)
        const rooms = data.rooms.map((room) => ({
          room,
          crew: roomCrew(data, room.id, date),
          staying: useOn(data, room.id, date) ? [] : room.stays.filter((stay) => coversDate(data.people, stay, date)),
        }))
        const planned = demand.assigned
        const actual = rooms.reduce(
          (sum, row) => sum + row.staying.filter((stay) => memberFor(data.people, stay)?.arrived === true).length,
          0,
        )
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
                  {demand.beds} needed · {planned} covered
                </span>
                <span className="fold-chev" aria-hidden="true">
                  {open ? '▾' : '▸'}
                </span>
              </span>
            </button>
            {open ? (
              <div className="fold-body">
                <div className="sub">{demand.beds - planned} beds still needed · Departure day excluded</div>
                <div className="sub">Guests marked arrived · {bedCount(actual)}</div>
                {rooms.map(({ room, staying, crew }) => {
                  const key = `${date}:${room.id}`
                  const roomOpen = openRooms[key] === true
                  return (
                    <div key={room.id}>
                      <button
                        type="button"
                        className="fold-heading room"
                        aria-expanded={roomOpen}
                        onClick={() => setOpenRooms((current) => ({ ...current, [key]: !roomOpen }))}
                      >
                        <span>
                          {roomLabel(room)} {useOn(data, room.id, date)?.purpose}
                          <span className="fold-meta">{staying.length} guests{crew.length > 0 && ` · ${teamCount(crew)} crew`}</span>
                        </span>
                        <span className="fold-chev" aria-hidden="true">
                          {roomOpen ? '▾' : '▸'}
                        </span>
                      </button>
                      {roomOpen ? (
                        <div className="room-people">
                          {crew.map((team) => <div key={team.id}>{team.role} × {team.count}</div>)}
                          {staying.length === 0 && !crew.length ? <div className="sub">No one in this room that day.</div> : null}
                          {staying.map((stay) => {
                            const person = data.people.find((row) => row.id === stay.personId)
                            const member = memberFor(data.people, stay)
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
    </details>
  )
}

function memberFor(people: Person[], stay: RoomStay) {
  const person = people.find((row) => row.id === stay.personId)
  return person?.members.find((row) => row.id === stay.memberId)
}

function coversDate(people: Person[], stay: RoomStay, date: string): boolean {
  const member = memberFor(people, stay)
  if (!member || (!member.arrival && !member.departure)) return false
  if (member.arrival && date < member.arrival) return false
  if (member.departure && date >= member.departure) return false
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
  const { data } = usePlanner()
  const [draft, setDraft] = useState(room)
  const [group, setGroup] = useState('')
  const [picked, setPicked] = useState<string[]>([])
  const groups = guestGroups(people)
  const inGroup = peopleInGroup(people, group).filter(({ member }) => member.accommodationRequired !== false)
  const taken = new Set(draft.stays.map((stay) => stay.memberId).filter(Boolean))
  const assignedElsewhere = new Set<string>()
  for (const other of rooms) {
    if (other.id === room.id) continue
    for (const stay of other.stays) {
      if (stay.memberId) assignedElsewhere.add(stay.memberId)
    }
  }
  const nameChoices = inGroup.filter((row) => !reservation(data, room.id, row.member) && !taken.has(row.member.id) && !assignedElsewhere.has(row.member.id))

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
    if (draft.stays.some((stay) => {
      const member = memberFor(people, stay)
      return member && !room.stays.some((old) => old.memberId === stay.memberId) && reservation(data, room.id, member)
    })) {
      window.alert('This room is reserved during the selected stay.')
      return
    }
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
                    .filter((row) => row.accommodationRequired !== false)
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
        {group && inGroup.length === 0 ? <small className="hint">No named guests in this group require accommodation.</small> : null}
        {group && inGroup.length > 0 && nameChoices.length === 0 ? (
          <small className="hint">
            {inGroup.some((row) => reservation(data, room.id, row.member))
              ? 'This room is reserved during guest stays. Check Room & space uses.'
              : inGroup.some((row) => assignedElsewhere.has(row.member.id))
              ? 'Everyone needing accommodation in this group already has a room.'
              : 'Everyone needing accommodation in this group is already in this room.'}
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
          <small className="hint">People already in another room are not listed. Use Move in the Assigned list to transfer a guest.</small>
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
