import { useMemo, useState } from 'react'
import { sumAttendance, syncKapda } from '../derive'
import { ATTENDANCE_FIELDS, KIND_LABEL, blankAttendance, formatDate, partyLine, partySize, uid } from '../format'
import { usePlanner } from '../store'
import type { GuestKind, Person } from '../types'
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
        lede="Each row is a household from the guest sheet, with who comes to which gathering. Add each person's name inside the group so they can be chosen for a room. Headcounts below are the sum of those rows. A manual total on a function replaces the sum until you clear it."
      />

      <section className="panel">
        <h2>Headcount</h2>
        <div className="stats">
          {data.functions.map((fn) => {
            const fromList = sumAttendance(data.people, fn.id)
            return (
              <div className="stat" key={fn.id}>
                <b>{fn.headcountOverride ?? fromList}</b>
                <span>
                  {fn.nameEnglish}
                  {fn.headcountOverride == null ? ` · list ${fromList}` : ' · manual'}
                </span>
              </div>
            )
          })}
          {data.extraEvents.map((event) => (
            <div className="stat" key={event.id}>
              <b>{sumAttendance(data.people, event.id)}</b>
              <span>{event.label}</span>
            </div>
          ))}
        </div>
        <details>
          <summary>Dates used for the extra columns</summary>
          <div className="grid-2" style={{ marginTop: 12 }}>
            {data.extraEvents.map((event) => (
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
                  {size != null ? ` · ${size} people` : ''}
                  {partyLine(person) ? ` · ${partyLine(person)}` : ''}
                  {person.mobile ? ` · ${person.mobile}` : ''}
                  {person.intimationByCall ? ' · intimation by call' : ''}
                </div>
                {person.members.length ? <div className="sub">{person.members.map((member) => member.name).join(', ')}</div> : null}
                <div className="chips">
                  {ATTENDANCE_FIELDS.filter((field) => (person.attendance[field.id] ?? 0) > 0).map((field) => (
                    <span className={`chip ${field.id === 'sheetCombined' ? 'quiet' : ''}`} key={field.id}>
                      {field.short} {person.attendance[field.id]}
                    </span>
                  ))}
                </div>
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

function blankPerson(): Person {
  return {
    id: uid('person'),
    name: '',
    group: '',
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
  return (
    <Sheet title={person.name ? person.name : 'New household'} onClose={onClose}>
      <Field label="Name" value={draft.name} onChange={(name) => setDraft({ ...draft, name })} />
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
        onClick={() => setDraft({ ...draft, members: [...draft.members, { id: uid('member'), name: '', kind: 'man' }] })}
      >
        Add a person
      </button>
      <h3>Who comes, and how many</h3>
      <div className="grid-2">
        {ATTENDANCE_FIELDS.map((field) => (
          <NumberField
            key={field.id}
            label={field.label}
            value={draft.attendance[field.id] ?? null}
            onChange={(value) => setDraft({ ...draft, attendance: { ...draft.attendance, [field.id]: value } })}
          />
        ))}
      </div>
      <h3>Clothes given to this household</h3>
      <div className="grid-3">
        <NumberField label="Saree" value={draft.saree} onChange={(saree) => setCount('saree', saree)} />
        <NumberField label="Dhoti kurta" value={draft.dhotiKurta} onChange={(dhotiKurta) => setCount('dhotiKurta', dhotiKurta)} />
        <NumberField label="Kurta pyjama" value={draft.kurtaPyjama} onChange={(kurtaPyjama) => setCount('kurtaPyjama', kurtaPyjama)} />
      </div>
      <NumberField label="Khounch / bidai packets" value={draft.bidai} onChange={(bidai) => setCount('bidai', bidai)} />
      <label className="field">
        <span>Invited</span>
        <YesNo value={draft.invited} onChange={(invited) => setDraft({ ...draft, invited })} />
      </label>
      <Field label="Notes" textarea value={draft.notes} onChange={(notes) => setDraft({ ...draft, notes })} />
      <button type="button" className="btn" onClick={() => draft.name.trim() && onSave(draft)}>
        Save
      </button>
      <p className="hint">Saving updates untouched clothes rows. A row you have already marked or noted is left as you set it.</p>
      <p className="hint">Dates such as {formatDate('2027-02-22')} follow the function pages.</p>
    </Sheet>
  )
}
