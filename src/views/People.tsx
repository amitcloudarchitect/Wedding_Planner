import { useState } from 'react'
import { Daily } from './Daily'
import { householdSize, attendFromStay, eventDate, householdCount, plannedHeadcount, sumAttendance } from '../derive'
import { ATTENDANCE_FIELDS, GARMENT_TYPES, KIND_LABEL, REMOVED_COLUMNS, blankAttendance, formatDate, guestGroups, uid } from '../format'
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
      <Daily expanded />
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

type GuestEdit = {
  person: Person
  mode: 'group' | 'record' | 'member'
  member?: GuestMember
}

function GuestEditor() {
  const { data, update } = usePlanner()
  const [query, setQuery] = useState('')
  const [missing, setMissing] = useState(false)
  const [expanded, setExpanded] = useState('')
  const [collapsedResults, setCollapsedResults] = useState<string[]>([])
  const [editing, setEditing] = useState<GuestEdit | null>(null)
  const q = query.trim().toLowerCase()
  const grouped = new Map<string, Person[]>()
  for (const person of data.people) {
    const group = person.group.trim() || 'No group'
    const rows = grouped.get(group) ?? []
    rows.push(person)
    grouped.set(group, rows)
  }
  const groups = [...grouped.keys()]
  const matches = (value: string) => value.toLowerCase().includes(q)

  function save(person: Person) {
    if (!editing) return
    const group = person.group.trim()
    update((draft) => {
      const current = draft.people.find((row) => row.id === person.id)
      if (editing.mode === 'member') {
        const member = person.members[0]
        const target = current ?? { ...editing.person, members: [] }
        const index = target.members.findIndex((row) => row.id === member.id)
        if (index < 0) target.members.push(member)
        else target.members[index] = member
        if (!current) draft.people.push(target)
      } else {
        const next = { ...person, group, name: editing.mode === 'record' ? person.name.trim() : group }
        if (current && editing.mode === 'group') {
          const previous = current.group.trim()
          for (const row of draft.people) {
            if (row.group.trim() === previous) row.group = group
          }
        }
        if (current) Object.assign(current, next, { members: current.members })
        else draft.people.push(next)
      }
    })
    if (editing.mode !== 'record') setMissing(false)
    setExpanded(group)
    setQuery('')
    setEditing(null)
  }

  function remove(person: Person, member?: GuestMember) {
    const label = member?.name ?? person.name
    if (!window.confirm(`Remove ${label} from ${person.group}? This also removes their room assignment.`)) return
    update((draft) => {
      if (member) {
        const current = draft.people.find((row) => row.id === person.id)
        if (current) current.members = current.members.filter((row) => row.id !== member.id)
      } else {
        draft.people = draft.people.filter((row) => row.id !== person.id)
      }
      for (const room of draft.rooms) {
        room.stays = room.stays.filter((stay) =>
          stay.personId !== person.id || (member != null && stay.memberId !== member.id))
      }
    })
  }

  const sections = groups.map((group) => {
    const records = grouped.get(group)!
    const container = records.find((row) => row.name.trim() === group)
    const entries: { person: Person; member?: GuestMember }[] = []
    for (const person of records) {
      if (missing && (person.householdSize != null || householdSize(person))) continue
      const showAll = matches(group) || matches(person.mobile) || matches(person.name)
      if (!person.members.length && person.name.trim() !== group && showAll) entries.push({ person })
      for (const member of person.members) {
        if (showAll || matches(member.name)) entries.push({ person, member })
      }
    }
    return { group, container, entries }
  }).filter(({ group, entries }) => (!missing && matches(group)) || entries.length)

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

      <section className="panel guest-directory">
        <h2>Groups</h2>
        <p className="hint">People include individual guests and each household’s largest function count or recorded size, whichever is higher. Missing household counts are shown separately. Function totals may differ.</p>
        <div className="search">
          <input className="bare" type="search" placeholder="Search by group, person or phone" value={query} onChange={(event) => { setQuery(event.target.value); setCollapsedResults([]) }} />
        </div>
        <label className="checkline">
          <input type="checkbox" checked={missing} onChange={(event) => { setMissing(event.target.checked); setCollapsedResults([]) }} />
          Only households missing a count
        </label>
        {!sections.length && <p className="hint">No matching guests or groups.</p>}
        {sections.map(({ group, container, entries }) => {
          const count = entries.reduce((sum, row) => sum + (row.member ? 1 : householdSize(row.person)), 0)
          const unknown = entries.filter((row) => !row.member && !householdSize(row.person) && row.person.householdSize == null).length
          const open = q || missing ? !collapsedResults.includes(group) : expanded === group
          return (
            <section key={group} className="guest-group">
              <button type="button" className="fold-heading" aria-expanded={open}
                onClick={() => {
                  if (q || missing) setCollapsedResults(open ? [...collapsedResults, group] : collapsedResults.filter((item) => item !== group))
                  else setExpanded(open ? '' : group)
                }}>
                <span>{group}</span>
                <span className="fold-side"><span className="fold-meta">{count} {count === 1 ? 'person' : 'people'}{unknown > 0 && ` · ${unknown} unknown`}</span>{open ? '▾' : '▸'}</span>
              </button>
              {open && <>
                <p className="hint">{entries.length} entries · {ATTENDANCE_FIELDS.map((field) => {
                  const total = entries.reduce((sum, row) => sum + (row.member ? Number(!!row.member.attending[field.id]) : row.person.attendance[field.id] ?? 0), 0)
                  return total ? field.short + ' ' + total : ''
                }).filter(Boolean).join(' · ')}</p>
                {entries.map(({ person, member }) => {
                  const name = member?.name ?? person.name
                  const dates = member && [member.arrival, member.departure].filter(Boolean).map((date) => formatDate(date, true)).join(' – ')
                  const events = member && ATTENDANCE_FIELDS.filter((field) => member.attending?.[field.id]).map((field) => field.short)
                  return (
                    <article key={member?.id ?? person.id} className="guest-line">
                      <div>
                        <strong>{name}</strong>
                        {member ? (
                          <div className="sub">
                            {[KIND_LABEL[member.kind], dates, member.accommodationRequired === false && 'No accommodation needed'].filter(Boolean).join(' · ')}
                            {!!events?.length && <div>{events.join(', ')}</div>}
                          </div>
                        ) : <div className="sub">{[householdSize(person) || person.householdSize === 0 ? 'Household · ' + householdSize(person) : 'Count pending', person.mobile, sheetCountLine(person)].filter(Boolean).join(' · ')}</div>}
                      </div>
                      <div className="guest-tools">
                        {member && <button type="button" className={`pill ${member.arrived ? 'yes' : 'no'}`} onClick={() =>
                          update((draft) => {
                            const row = draft.people.find((item) => item.id === person.id)?.members.find((item) => item.id === member.id)
                            if (row) row.arrived = !row.arrived
                          })}>{member.arrived ? 'Arrived' : 'Not arrived'}</button>}
                        <button className="btn ghost tiny" onClick={() => setEditing({ person, member, mode: member ? 'member' : 'record' })}>Edit</button>
                        <button className="btn ghost tiny" onClick={() => remove(person, member)}>Remove</button>
                      </div>
                    </article>
                  )
                })}
                {!entries.length && <p className="hint">No members yet.</p>}
                <div className="guest-tools">
                  <button className="btn tiny" onClick={() => setEditing({
                    mode: 'member', member: blankMember(), person: container ?? { ...blankPerson(), group, name: group },
                  })}>Add member</button>
                  {container && <button className="btn ghost tiny" onClick={() => setEditing({ person: container, mode: 'group' })}>Group details</button>}
                  {container && !entries.length && !q && <button className="btn ghost tiny" onClick={() => remove(container)}>Remove group</button>}
                </div>
              </>}
            </section>
          )
        })}
        <button className="btn" style={{ marginTop: 16 }} onClick={() => setEditing({ person: blankPerson(), mode: 'group' })}>Add group</button>
      </section>
      {editing && <PersonSheet {...editing} groups={groups} onClose={() => setEditing(null)} onSave={save} />}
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
    members: [],
  }
}

function PersonSheet({
  person, mode, member: selected,
  groups,
  onClose,
  onSave,
}: GuestEdit & {
  groups: string[]
  onClose: () => void
  onSave: (person: Person) => void
}) {
  const { data } = usePlanner()
  const [draft, setDraft] = useState<Person>(() => ({
    ...person,
    group: person.group.trim() || (person.name ? 'No group' : ''),
    members: selected ? [selected] : person.members,
  }))
  const groupName = draft.group.trim()
  const creating = mode === 'group' && !person.name
  const duplicate = mode === 'group' && groups.some((group) =>
    group !== person.group.trim() && group.toLowerCase() === groupName.toLowerCase())
  const valid = groupName && !duplicate && (mode === 'group' ||
    (mode === 'record' ? draft.name.trim() && draft.name.trim() !== groupName : draft.members[0].name.trim()))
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
    <Sheet title={creating ? 'New group' : mode === 'member' ? selected?.name || 'Add member' : person.name} onClose={onClose}>
      {!creating && mode !== 'group' && <p className="hint">{groupName}</p>}
      {mode !== 'member' && <>
      <div className="grid-2">
        {mode === 'record' ? (
          <Field label="Name" value={draft.name} onChange={(name) => setDraft({ ...draft, name })} />
        ) : (
          <label className="field">
            <span>Group</span>
            <input className="bare" required value={draft.group} onChange={(event) => setDraft({ ...draft, group: event.target.value })} />
            {duplicate && <small role="alert">This group already exists. Open it to add a member.</small>}
          </label>
        )}
        <Field label="Mobile" value={draft.mobile} onChange={(mobile) => setDraft({ ...draft, mobile })} />
      </div>
      <label className="checkline">
        <input type="checkbox" checked={draft.intimationByCall} onChange={(event) => setDraft({ ...draft, intimationByCall: event.target.checked })} />
        Intimation by call
      </label>
      {mode === 'record' && <>
        <NumberField label="Household size" value={draft.householdSize ?? null}
          hint="Leave blank to use the highest function count. Enter the total if different people attend different events."
          onChange={(householdSize) => setDraft({ ...draft, householdSize })} />
        <h3>Guests per function</h3>
        <div className="grid-2">
          {ATTENDANCE_FIELDS.map(({ id, short }) => (
            <NumberField key={id} label={short} value={draft.attendance[id]}
              onChange={(count) => setDraft({ ...draft, attendance: { ...draft.attendance, [id]: count } })} />
          ))}
        </div>
      </>}
      </>}
      {mode === 'member' && draft.members.map((member) => (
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
        </div>
      ))}
      {mode !== 'member' && <>
      <NumberField label="Khounch / bidai packets" value={draft.bidai} onChange={(bidai) => setCount('bidai', bidai)} />
      <label className="field">
        <span>Invited</span>
        <YesNo value={draft.invited} onChange={(invited) => setDraft({ ...draft, invited })} />
      </label>
      <Field label="Notes" textarea value={draft.notes} onChange={(notes) => setDraft({ ...draft, notes })} />
      </>}
      <button type="button" className="btn" disabled={!valid} onClick={() => onSave(selected
        ? { ...draft, members: [{ ...draft.members[0], name: draft.members[0].name.trim() }] }
        : draft)}>
        Save
      </button>
    </Sheet>
  )
}
