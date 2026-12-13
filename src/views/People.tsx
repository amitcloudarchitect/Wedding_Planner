import { useMemo, useState } from 'react'
import { attendFromStay, eventDate, groupCounts, householdCount, plannedHeadcount, sumAttendance, syncKapda } from '../derive'
import { ATTENDANCE_FIELDS, GARMENT_TYPES, KIND_LABEL, REMOVED_COLUMNS, blankAttendance, formatDate, guestGroups, partyLine, partySize, uid } from '../format'
import { usePlanner } from '../store'
import type { GuestKind, GuestMember, Person } from '../types'
import { GeneralNav, SectionTabs } from './DayPlan'
import { Field, NumberField, PageHeader, Sheet, YesNo } from '../ui'

export function PeoplePage({ part }: { part: 'overview' | 'prep' }) {
  if (part === 'overview') return <GuestOverview />
  return <GuestEditor />
}

function GuestOverview() {
  const { data } = usePlanner()
  const [openDates, setOpenDates] = useState<Record<string, boolean>>({})
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({})
  const byDate = new Map<string, { arriving: GuestMove[]; leaving: GuestMove[] }>()
  for (const person of data.people) {
    const group = person.group.trim() || 'No group'
    for (const member of person.members) {
      if (!member.name.trim()) continue
      const move = { id: member.id, label: `${member.name} · ${person.name}`, group }
      if (member.arrival) {
        const row = byDate.get(member.arrival) ?? { arriving: [], leaving: [] }
        row.arriving.push(move)
        byDate.set(member.arrival, row)
      }
      if (member.departure) {
        const row = byDate.get(member.departure) ?? { arriving: [], leaving: [] }
        row.leaving.push(move)
        byDate.set(member.departure, row)
      }
    }
  }
  const dates = [...byDate.keys()].sort()
  const groupOrder = guestGroups(data.people)
  return (
    <>
      <PageHeader hindi="मेहमान" english="Guest list" />
      <GeneralNav current="guests" />
      <SectionTabs base="general/guests" part="overview" />
      <section className="panel">
        <h2>Arrivals and departures</h2>
        {dates.length === 0 ? <p className="note">No arrival or departure dates yet.</p> : null}
        {dates.map((date, index) => {
          const open = openDates[date] ?? index === 0
          const row = byDate.get(date)!
          const groups = groupsOnDate(groupOrder, row)
          return (
            <div className="fold-block" key={date}>
              <button type="button" className="fold-heading" aria-expanded={open} onClick={() => setOpenDates((current) => ({ ...current, [date]: !open }))}>
                <span>{formatDate(date)}</span>
                <span className="fold-side">
                  <span className="fold-meta">
                    {row.arriving.length} arriving · {row.leaving.length} leaving
                  </span>
                  <span className="fold-chev" aria-hidden="true">
                    {open ? '▾' : '▸'}
                  </span>
                </span>
              </button>
              {open ? (
                <div className="fold-body">
                  {groups.map((group, groupIndex) => {
                    const key = `${date}:${group}`
                    const groupOpen = openGroups[key] ?? groupIndex === 0
                    const arriving = row.arriving.filter((move) => move.group === group)
                    const leaving = row.leaving.filter((move) => move.group === group)
                    return (
                      <div className="fold-block" key={group}>
                        <button type="button" className="fold-heading room" aria-expanded={groupOpen} onClick={() => setOpenGroups((current) => ({ ...current, [key]: !groupOpen }))}>
                          <span>
                            {group}
                            <span className="fold-meta">
                              {arriving.length} arriving · {leaving.length} leaving
                            </span>
                          </span>
                          <span className="fold-chev" aria-hidden="true">
                            {groupOpen ? '▾' : '▸'}
                          </span>
                        </button>
                        {groupOpen ? (
                          <div className="room-people">
                            {arriving.length > 0 ? <div className="sub">Arriving</div> : null}
                            {arriving.map((move) => (
                              <div className="stay-person" key={`in-${move.id}`}>{move.label}</div>
                            ))}
                            {leaving.length > 0 ? <div className="sub">Leaving</div> : null}
                            {leaving.map((move) => (
                              <div className="stay-person" key={`out-${move.id}`}>{move.label}</div>
                            ))}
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
    </>
  )
}

interface GuestMove {
  id: string
  label: string
  group: string
}

function groupsOnDate(order: string[], row: { arriving: GuestMove[]; leaving: GuestMove[] }): string[] {
  const present = new Set([...row.arriving, ...row.leaving].map((move) => move.group))
  const known = order.filter((group) => present.has(group))
  const extra = [...present].filter((group) => !order.includes(group))
  return [...known, ...extra]
}

function GuestEditor() {
  const { data, update } = usePlanner()
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState('All')
  const [editing, setEditing] = useState<Person | null>(null)
  const groups = ['All', ...new Set(data.people.map((person) => person.group).filter(Boolean))]

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return data.people.filter((person) => {
      if (group !== 'All' && person.group !== group) return false
      if (!q) return true
      const names = person.members.map((member) => member.name).join(' ')
      return `${person.name} ${person.mobile} ${person.group} ${names}`.toLowerCase().includes(q)
    })
  }, [data.people, query, group])

  function save(person: Person) {
    const members = person.members.map((member) => ({ ...member, name: member.name.trim(), side: '' as const })).filter((member) => member.name)
    const ids = new Set(members.map((member) => member.id))
    const next = { ...person, group: person.group.trim(), name: person.name.trim() || person.group.trim(), side: '' as const, members, ...groupCounts(members) }
    update((draft) => {
      const index = draft.people.findIndex((row) => row.id === next.id)
      if (index >= 0) draft.people[index] = next
      else draft.people.unshift(next)
      for (const room of draft.rooms) {
        room.stays = room.stays.filter((stay) => stay.personId !== next.id || !stay.memberId || ids.has(stay.memberId))
      }
      draft.kapda = syncKapda(draft.people, draft.kapda)
    })
    if (group !== 'All') setGroup(next.group)
    setEditing(null)
  }

  function remove(id: string) {
    update((draft) => {
      draft.people = draft.people.filter((person) => person.id !== id)
      for (const room of draft.rooms) room.stays = room.stays.filter((stay) => stay.personId !== id)
    })
  }

  return (
    <>
      <PageHeader hindi="मेहमान" english="Guest list · Preparation" />
      <GeneralNav current="guests" />
      <SectionTabs base="general/guests" part="prep" />

      <section className="panel">
        <h2>Headcount</h2>
        <div className="stats">
          {data.functions.map((fn) => {
            const named = sumAttendance(data.people, fn.id)
            const sheet = householdCount(data.people, fn.id)
            const fromList = named + sheet
            const estimate = fn.id === 'siddhant' || fn.id === 'shaadi'
            return (
              <div className="stat" key={fn.id}>
                <b>{estimate ? plannedHeadcount(fn, data.people, data) : (fn.headcountOverride ?? fromList)}</b>
                <span>
                  {fn.nameEnglish}
                  {estimate ? ' · estimate' : fn.headcountOverride == null ? (sheet ? ' · list' : ` · named ${named}`) : ' · manual'}
                </span>
              </div>
            )
          })}
          {data.extraEvents.filter((event) => !REMOVED_COLUMNS.has(event.id)).map((event) => (
            <div className="stat" key={event.id}>
              <b>{sumAttendance(data.people, event.id)}</b>
              <span>{event.label}</span>
            </div>
          ))}
        </div>
        <details>
          <summary>Dates used for the extra columns</summary>
          <div className="grid-2" style={{ marginTop: 12 }}>
            {data.extraEvents.filter((event) => !REMOVED_COLUMNS.has(event.id)).map((event) => (
              <Field
                key={event.id}
                label={event.label}
                type="date"
                value={event.date}
                hint={event.hint}
                onChange={(date) =>
                  update((draft) => {
                    const row = draft.extraEvents.find((item) => item.id === event.id)
                    if (row) row.date = date
                  })
                }
              />
            ))}
          </div>
        </details>
      </section>

      <section className="panel">
        <div className="panel-bar">
          <h2>Groups</h2>
          <button type="button" className="btn tiny" onClick={() => setEditing(blankPerson())}>
            Add group
          </button>
        </div>
        <div className="search">
          <input className="bare" placeholder="Search by group, person or phone" value={query} onChange={(event) => setQuery(event.target.value)} />
        </div>
        <div className="chips">
          {groups.map((name) => (
            <button type="button" key={name} className={`chip ${group === name ? 'on' : ''}`} onClick={() => setGroup(name)}>
              {name}
            </button>
          ))}
        </div>
        <p className="hint">
          Showing {visible.length} of {data.people.length}.
        </p>
        {visible.map((person) => {
          const size = partySize(person) ?? 0
          return (
            <article className="person-card" key={person.id}>
              <div>
                <h3>{person.group.trim() || person.name}</h3>
                <div className="sub">
                  {`${size} ${size === 1 ? 'person' : 'people'}`}
                  {partyLine(person) ? ` · ${partyLine(person)}` : ''}
                  {sheetCountLine(person) ? ` · ${sheetCountLine(person)}` : ''}
                  {person.mobile ? ` · ${person.mobile}` : ''}
                  {person.intimationByCall ? ' · intimation by call' : ''}
                </div>
                {person.members.map((member) => (
                  <div className="member-line" key={member.id}>
                    <span>
                      {member.name || 'Unnamed'}
                      {member.accommodationRequired === false && ' · No accommodation needed'}
                      {member.arrival || member.departure ? ` · ${member.arrival ? formatDate(member.arrival, true) : '…'} – ${member.departure ? formatDate(member.departure, true) : '…'}` : ''}
                      {ATTENDANCE_FIELDS.filter((field) => member.attending?.[field.id]).length
                        ? ` · ${ATTENDANCE_FIELDS.filter((field) => member.attending[field.id]).map((field) => field.short).join(', ')}`
                        : ''}
                    </span>
                    <button
                      type="button"
                      className={`pill ${member.arrived ? 'yes' : 'no'}`}
                      onClick={() =>
                        update((draft) => {
                          const household = draft.people.find((row) => row.id === person.id)
                          const named = household?.members.find((row) => row.id === member.id)
                          if (named) named.arrived = !named.arrived
                        })
                      }
                    >
                      {member.arrived ? 'Arrived' : 'Not arrived'}
                    </button>
                  </div>
                ))}
              </div>
              <div className="row-actions">
                <button type="button" className="btn ghost tiny" onClick={() => setEditing({
                  ...person,
                  members: [blankMember(), ...person.members],
                })}>
                  Add a person
                </button>
                <button type="button" className="btn ghost tiny" onClick={() => setEditing(structuredClone(person))}>
                  Edit
                </button>
                <button
                  type="button"
                  className="btn ghost tiny"
                  onClick={() => {
                    if (window.confirm(`Remove ${person.group.trim() || person.name}? Their room assignment goes too. Clothes already listed stay on the kapda page.`)) remove(person.id)
                  }}
                >
                  Remove
                </button>
              </div>
            </article>
          )
        })}
      </section>

      {editing ? <PersonSheet person={editing} groups={groups.filter((name) => name !== 'All')} onClose={() => setEditing(null)} onSave={save} /> : null}
    </>
  )
}

function AddGarment({ onAdd }: { onAdd: (name: string) => void }) {
  const [name, setName] = useState('')
  return (
    <div className="row-actions" style={{ marginTop: 8 }}>
      <Field label="Another garment" value={name} onChange={setName} />
      <button
        type="button"
        className="btn ghost tiny"
        onClick={() => {
          const trimmed = name.trim()
          if (!trimmed) return
          onAdd(trimmed)
          setName('')
        }}
      >
        Add garment
      </button>
    </div>
  )
}

const FEBRUARY_2027 = Array.from({ length: 28 }, (_, index) => `2027-02-${String(index + 1).padStart(2, '0')}`)
const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']

function FebruaryDate({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false)
  const outside = value !== '' && !value.startsWith('2027-02-')
  return (
    <div className="field">
      <span>{label}</span>
      <button type="button" className="bare date-trigger" aria-label={label} aria-expanded={open} onClick={() => setOpen((current) => !current)}>
        {value ? formatDate(value) : 'Choose a day in February 2027'}
      </button>
      {outside ? <small className="hint">This saved date is outside February 2027. Pick a day below to replace it.</small> : null}
      {open ? (
        <div className="month-cal" role="group" aria-label="February 2027">
          <div className="month-cal-title">February 2027</div>
          <div className="month-cal-grid">
            {WEEKDAYS.map((day) => (
              <span className="dow" key={day}>
                {day}
              </span>
            ))}
            <span />
            {FEBRUARY_2027.map((iso) => (
              <button
                type="button"
                key={iso}
                className={value === iso ? 'on' : ''}
                aria-label={`${label} ${formatDate(iso)}`}
                aria-pressed={value === iso}
                onClick={() => {
                  onChange(iso)
                  setOpen(false)
                }}
              >
                {Number(iso.slice(-2))}
              </button>
            ))}
          </div>
          {value ? (
            <button
              type="button"
              className="btn ghost tiny"
              onClick={() => {
                onChange('')
                setOpen(false)
              }}
            >
              Clear
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

function CountField({ label, value }: { label: string; value: number }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input className="counted" readOnly value={value} aria-label={label} />
    </label>
  )
}

function sheetCountLine(person: Person): string {
  if (person.members.some((member) => member.name.trim())) return ''
  return ATTENDANCE_FIELDS.flatMap((field) => {
    const value = person.attendance?.[field.id]
    return typeof value === 'number' ? [`${field.short} ${value}`] : []
  }).join(' · ')
}

function blankMember(): GuestMember {
  return { id: uid('member'), name: '', kind: 'man', side: '', arrival: '', departure: '', attending: {}, arrived: false, accommodationRequired: true, clothes: [] }
}

function garmentOptions(member: GuestMember): string[] {
  return [...GARMENT_TYPES, ...(member.clothes ?? []).filter((name) => !GARMENT_TYPES.includes(name))]
}

function blankPerson(): Person {
  return {
    id: uid('person'),
    name: '',
    group: '',
    side: '',
    mobile: '',
    intimationByCall: false,
    adultMale: null,
    adultFemale: null,
    boys: null,
    girls: null,
    attendance: blankAttendance(),
    saree: null,
    dhotiKurta: null,
    kurtaPyjama: null,
    bidai: null,
    invited: false,
    physicalInvite: 'not-done',
    onlineInvite: 'not-done',
    notes: '',
    members: [blankMember()],
  }
}

function PersonSheet({
  person,
  groups,
  onClose,
  onSave,
}: {
  person: Person
  groups: string[]
  onClose: () => void
  onSave: (person: Person) => void
}) {
  const { data } = usePlanner()
  const [draft, setDraft] = useState<Person>(() => ({
    ...person,
    group: person.group.trim() || person.name.trim(),
  }))
  const groupName = draft.group.trim()
  const duplicate = groupName.toLowerCase() !== person.group.trim().toLowerCase() &&
    groups.some((group) => group.trim().toLowerCase() === groupName.toLowerCase())
  const counts = groupCounts(draft.members)
  const named = draft.members.filter((member) => member.name.trim())
  const functionDates = Object.fromEntries(ATTENDANCE_FIELDS.map((field) => [field.id, eventDate(data, field.id)]))
  function setCount(key: keyof Person, value: number | null) {
    setDraft({ ...draft, [key]: value })
  }
  function patchMember(id: string, patch: Partial<GuestMember>) {
    setDraft({
      ...draft,
      members: draft.members.map((row) => {
        if (row.id !== id) return row
        const next = { ...row, ...patch }
        if (!('arrival' in patch) && !('departure' in patch)) return next
        const attending = attendFromStay(next, functionDates)
        return attending ? { ...next, attending } : next
      }),
    })
  }
  return (
    <Sheet title={person.group.trim() || person.name || 'New group'} onClose={onClose}>
      <div className="grid-2">
        <label className="field">
          <span>Group</span>
          <input className="bare" required list="groups" value={draft.group} onChange={(event) => setDraft({ ...draft, group: event.target.value })} />
          <datalist id="groups">
            {groups.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
          {duplicate && <small role="alert">This group already exists. Open it and choose Add a person.</small>}
        </label>
        <Field label="Mobile" value={draft.mobile} onChange={(mobile) => setDraft({ ...draft, mobile })} />
      </div>
      <label className="checkline">
        <input type="checkbox" checked={draft.intimationByCall} onChange={(event) => setDraft({ ...draft, intimationByCall: event.target.checked })} />
        Intimation by call
      </label>
      <div className="grid-2">
        <CountField label="Adult men" value={counts.adultMale} />
        <CountField label="Adult women" value={counts.adultFemale} />
        <CountField label="Boys" value={counts.boys} />
        <CountField label="Girls" value={counts.girls} />
      </div>
      <p className="hint">Counts update automatically as you add people.</p>
      <h3>People in this group</h3>
      <p className="hint">{named.length} named. {named.filter((member) => member.accommodationRequired !== false).length} need accommodation.</p>
      {draft.members.map((member) => (
        <div className="stay" key={member.id}>
          <div className="grid-2">
            <Field
              label="Name"
              value={member.name}
              onChange={(name) =>
                setDraft({
                  ...draft,
                  members: draft.members.map((row) => (row.id === member.id ? { ...row, name } : row)),
                })
              }
            />
            <label className="field">
              <span>Who</span>
              <select
                className="bare"
                value={member.kind}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    members: draft.members.map((row) => (row.id === member.id ? { ...row, kind: event.target.value as GuestKind } : row)),
                  })
                }
              >
                {(Object.keys(KIND_LABEL) as GuestKind[]).map((kind) => (
                  <option key={kind} value={kind}>
                    {KIND_LABEL[kind]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="grid-2">
            <FebruaryDate label="Arrival" value={member.arrival || ''} onChange={(arrival) => patchMember(member.id, { arrival })} />
            <FebruaryDate label="Departure" value={member.departure || ''} onChange={(departure) => patchMember(member.id, { departure })} />
          </div>
          <div className="field">
            <span>Accommodation required</span>
            <YesNo
              value={member.accommodationRequired !== false}
              onChange={(accommodationRequired) => patchMember(member.id, { accommodationRequired })}
            />
            {member.accommodationRequired === false && (
              <small className="hint">Saving releases any assigned bed. Meals and attendance stay unchanged.</small>
            )}
          </div>
          <div className="field">
            <span>Arrived</span>
            <YesNo value={member.arrived === true} onChange={(arrived) => patchMember(member.id, { arrived })} yes="Arrived" no="Not arrived" />
            <small className="hint">Who is actually here. Function below is who is expected.</small>
          </div>
          <h4>Function</h4>
          <p className="hint">Filled from arrival and departure when both dates are set. Arrived stays separate.</p>
          <div className="checks">
            <label className="checkline">
              <input
                type="checkbox"
                checked={ATTENDANCE_FIELDS.every((field) => member.attending?.[field.id])}
                onChange={(event) => {
                  const attending = { ...member.attending }
                  for (const field of ATTENDANCE_FIELDS) attending[field.id] = event.target.checked
                  patchMember(member.id, { attending })
                }}
              />
              All
            </label>
            {ATTENDANCE_FIELDS.map((field) => (
              <label className="checkline" key={field.id}>
                <input
                  type="checkbox"
                  checked={Boolean(member.attending?.[field.id])}
                  onChange={(event) => patchMember(member.id, { attending: { ...member.attending, [field.id]: event.target.checked } })}
                />
                {field.label}
              </label>
            ))}
          </div>
          <h4>Clothes given</h4>
          <div className="checks">
            {garmentOptions(member).map((name) => (
              <label className="checkline" key={name}>
                <input
                  type="checkbox"
                  checked={member.clothes?.includes(name) ?? false}
                  onChange={(event) => {
                    const clothes = event.target.checked ? [...(member.clothes ?? []), name] : (member.clothes ?? []).filter((item) => item !== name)
                    patchMember(member.id, { clothes })
                  }}
                />
                {name}
              </label>
            ))}
          </div>
          <AddGarment
            onAdd={(name) => {
              if (member.clothes?.includes(name)) return
              patchMember(member.id, { clothes: [...(member.clothes ?? []), name] })
            }}
          />
          <button
            type="button"
            className="btn ghost tiny"
            onClick={() => setDraft({ ...draft, members: draft.members.filter((row) => row.id !== member.id) })}
          >
            Remove this person
          </button>
        </div>
      ))}
      <button
        type="button"
        className="btn ghost tiny"
        onClick={() => setDraft({ ...draft, members: [...draft.members, blankMember()] })}
      >
        Add a person
      </button>
      <NumberField label="Khounch / bidai packets" value={draft.bidai} onChange={(bidai) => setCount('bidai', bidai)} />
      <label className="field">
        <span>Invited</span>
        <YesNo value={draft.invited} onChange={(invited) => setDraft({ ...draft, invited })} />
      </label>
      <Field label="Notes" textarea value={draft.notes} onChange={(notes) => setDraft({ ...draft, notes })} />
      <button type="button" className="btn" disabled={!groupName || duplicate} onClick={() => onSave({
        ...draft,
        name: person.group.trim() && person.name.trim() !== person.group.trim() ? person.name : draft.group.trim(),
      })}>
        Save
      </button>
      <p className="hint">Saving adds a clothes row for each garment ticked on a named person.</p>
      <p className="hint">Planned food and beds follow arrival and departure. Actual counts only people marked Arrived. Function is who is expected, and it does not change those counts.</p>
    </Sheet>
  )
}
