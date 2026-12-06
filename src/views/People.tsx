import { useMemo, useState } from 'react'
import { plannedHeadcount, sumAttendance, syncKapda } from '../derive'
import { ATTENDANCE_FIELDS, GARMENT_TYPES, KIND_LABEL, REMOVED_COLUMNS, blankAttendance, formatDate, partyLine, partySize, uid } from '../format'
import { usePlanner } from '../store'
import type { GuestKind, GuestMember, GuestSide, Person } from '../types'
import { GeneralNav } from './DayPlan'
import { Field, NumberField, PageHeader, Sheet, YesNo } from '../ui'

export function PeoplePage() {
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
    const members = person.members.map((member) => ({ ...member, name: member.name.trim() })).filter((member) => member.name)
    const ids = new Set(members.map((member) => member.id))
    const next = { ...person, name: person.name.trim(), members }
    update((draft) => {
      const index = draft.people.findIndex((row) => row.id === next.id)
      if (index >= 0) draft.people[index] = next
      else draft.people.unshift(next)
      for (const room of draft.rooms) {
        room.stays = room.stays.filter((stay) => stay.personId !== next.id || !stay.memberId || ids.has(stay.memberId))
      }
      draft.kapda = syncKapda(draft.people, draft.kapda)
    })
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
      <PageHeader
        hindi="मेहमान"
        english="Guest list"
        lede="Each household keeps its count of men, women, and children. Mark a household as bride’s side. That count is the bride’s side on Siddhant and Shubh Vivah. Function, clothes, and February travel dates stay on each person’s name."
      />
      <GeneralNav current="guests" />

      <section className="panel">
        <h2>Headcount</h2>
        <div className="stats">
          {data.functions.map((fn) => {
            const fromList = sumAttendance(data.people, fn.id)
            const estimate = fn.id === 'siddhant' || fn.id === 'shaadi'
            return (
              <div className="stat" key={fn.id}>
                <b>{estimate ? plannedHeadcount(fn, data.people, data) : (fn.headcountOverride ?? fromList)}</b>
                <span>
                  {fn.nameEnglish}
                  {estimate ? ' · estimate' : fn.headcountOverride == null ? ` · named ${fromList}` : ' · manual'}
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
          <h2>Households</h2>
          <button type="button" className="btn tiny" onClick={() => setEditing(blankPerson())}>
            Add someone
          </button>
        </div>
        <div className="search">
          <input className="bare" placeholder="Search by household, a person's name, place, or phone" value={query} onChange={(event) => setQuery(event.target.value)} />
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
          const size = partySize(person)
          return (
            <article className="person-card" key={person.id}>
              <div>
                <h3>{person.name}</h3>
                <div className="sub">
                  {person.group}
                  {person.side === 'bride' ? ' · bride’s side' : ''}
                  {size != null ? ` · ${size} people` : ''}
                  {partyLine(person) ? ` · ${partyLine(person)}` : ''}
                  {person.mobile ? ` · ${person.mobile}` : ''}
                  {person.intimationByCall ? ' · intimation by call' : ''}
                </div>
                {person.members.map((member) => (
                  <div className="sub" key={member.id}>
                    {member.name || 'Unnamed'}
                    {member.arrival || member.departure ? ` · ${member.arrival ? formatDate(member.arrival, true) : '…'} – ${member.departure ? formatDate(member.departure, true) : '…'}` : ''}
                    {ATTENDANCE_FIELDS.filter((field) => member.attending?.[field.id]).length
                      ? ` · ${ATTENDANCE_FIELDS.filter((field) => member.attending[field.id]).map((field) => field.short).join(', ')}`
                      : ''}
                  </div>
                ))}
              </div>
              <div className="row-actions">
                <button type="button" className="btn ghost tiny" onClick={() => setEditing(structuredClone(person))}>
                  Edit
                </button>
                <button
                  type="button"
                  className="btn ghost tiny"
                  onClick={() => {
                    if (window.confirm(`Remove ${person.name}? Their room assignment goes too. Clothes already listed stay on the kapda page.`)) remove(person.id)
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

function blankMember(): GuestMember {
  return { id: uid('member'), name: '', kind: 'man', side: '', arrival: '', departure: '', attending: {}, clothes: [] }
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
  const [draft, setDraft] = useState(person)
  function setCount(key: keyof Person, value: number | null) {
    setDraft({ ...draft, [key]: value })
  }
  function patchMember(id: string, patch: Partial<GuestMember>) {
    setDraft({
      ...draft,
      members: draft.members.map((row) => (row.id === id ? { ...row, ...patch } : row)),
    })
  }
  return (
    <Sheet title={person.name ? person.name : 'New household'} onClose={onClose}>
      <Field label="Name" value={draft.name} onChange={(name) => setDraft({ ...draft, name })} />
      <label className="field">
        <span>Side</span>
        <select className="bare" value={draft.side || ''} onChange={(event) => setDraft({ ...draft, side: event.target.value as GuestSide })}>
          <option value="">Not marked</option>
          <option value="bride">Bride's side</option>
        </select>
        <small className="hint">Bride’s side households are added into the Siddhant and Shubh Vivah estimates.</small>
      </label>
      <div className="grid-2">
        <label className="field">
          <span>Group</span>
          <input className="bare" list="groups" value={draft.group} onChange={(event) => setDraft({ ...draft, group: event.target.value })} />
          <datalist id="groups">
            {groups.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </label>
        <Field label="Mobile" value={draft.mobile} onChange={(mobile) => setDraft({ ...draft, mobile })} />
      </div>
      <label className="checkline">
        <input type="checkbox" checked={draft.intimationByCall} onChange={(event) => setDraft({ ...draft, intimationByCall: event.target.checked })} />
        Intimation by call
      </label>
      <div className="grid-2">
        <NumberField label="Adult men" value={draft.adultMale} onChange={(adultMale) => setCount('adultMale', adultMale)} />
        <NumberField label="Adult women" value={draft.adultFemale} onChange={(adultFemale) => setCount('adultFemale', adultFemale)} />
        <NumberField label="Boys" value={draft.boys} onChange={(boys) => setCount('boys', boys)} />
        <NumberField label="Girls" value={draft.girls} onChange={(girls) => setCount('girls', girls)} />
      </div>
      <h3>Each person in this group</h3>
      <p className="hint">
        {partyLine(draft) || 'No counts yet'}. {draft.members.length} named
        {partySize(draft) != null ? ` of ${partySize(draft)} counted` : ''}. Named people can be chosen for a room.
      </p>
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
          <h4>Function</h4>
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
      <button type="button" className="btn" onClick={() => draft.name.trim() && onSave(draft)}>
        Save
      </button>
      <p className="hint">Saving adds a clothes row for each garment given to a named person. A row you have already marked or noted is left as you set it.</p>
      <p className="hint">Arrival and departure are what accommodation and food use for each day.</p>
    </Sheet>
  )
}
