import { VenueLink } from '../VenueLink'
import { useMemo, useState } from 'react'
import { Crew } from './Crew'
import { Daily } from './Daily'
import { reservation } from '../spaces'
import { dailyPlan, presentGuests, mealLabel, planningEnd, householdSize, comingCount, eatingSummary, functionEstimate, guestTotal, mealHeadcount, plannedHeadcount } from '../derive'
import { KIND_LABEL, STATUS_LABEL, assignmentLabel, formatDate, stayKey } from '../format'
import { FUNCTION_NAV, REPORT_NAV } from '../routes'
import { statusCounts, taskRows } from '../status'
import { usePlanner } from '../store'
import type { Person, TriStatus } from '../types'
import { PageHeader } from '../ui'

const PILL: Record<TriStatus, string> = {
  'not-done': 'todo',
  'in-progress': 'progress',
  done: 'done',
}

export function ReportsPage({ section }: { section: string }) {
  const current = REPORT_NAV.some((item) => item.id === section) ? section : 'guests'
  return (
    <>
      <PageHeader
        hindi="रिपोर्ट"
        english="Reports"
        lede="A read-out of the whole marriage. Change the lists from the menu; these pages follow whatever you save."
      />
      <nav className="section-switch" aria-label="Reports">
        {REPORT_NAV.map((item) => (
          <a key={item.id} className={item.id === current ? 'on' : ''} href={`#/reports/${item.id}`}>
            {item.label}
          </a>
        ))}
      </nav>
      {current === 'guests' ? <><Daily /><GuestsReport /></> : null}
      {current === 'names' ? <NamesReport /> : null}
      {current === 'rooms' ? <><Daily /><Crew /><RoomsReport /></> : null}
      {current === 'clothes' ? <ClothesReport /> : null}
      {current === 'food' ? <FoodReport /> : null}
      {current === 'tasks' ? <TasksReport /> : null}
    </>
  )
}

function GuestsReport() {
  const { data } = usePlanner()
  const [query, setQuery] = useState('')
  const [only, setOnly] = useState('all')
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return data.people.filter((person) => {
      if (only !== 'all' && listedCount(person, only) === 0) return false
      if (!q) return true
      const names = person.members.map((member) => member.name).join(' ')
      return `${person.name} ${person.group} ${names}`.toLowerCase().includes(q)
    })
  }, [data.people, query, only])
  const counted = data.people.reduce((sum, person) => sum + householdSize(person), 0)

  return (
    <section className="panel">
      <div className="panel-bar">
        <h2>Guests by function</h2>
        <a className="btn ghost tiny" href="#/general/guests/prep">
          Edit guest list
        </a>
      </div>
      <div className="stats">
        <div className="stat">
          <b>{data.people.length}</b>
          <span>Households</span>
        </div>
        <div className="stat">
          <b>{data.people.reduce((sum, person) => sum + person.members.length, 0)}</b>
          <span>Named people</span>
        </div>
        <div className="stat">
          <b>{counted}</b>
          <span>Known group members</span>
        </div>
      </div>
      <div className="search">
        <input className="bare" placeholder="Filter by household, group, or a person's name" value={query} onChange={(event) => setQuery(event.target.value)} />
      </div>
      <label className="field">
        <span>Show households attending</span>
        <select className="bare" value={only} onChange={(event) => setOnly(event.target.value)}>
          <option value="all">Every function</option>
          {FUNCTION_NAV.map((fn) => (
            <option key={fn.id} value={fn.id}>
              {fn.label}
            </option>
          ))}
        </select>
      </label>
      {[...new Set(rows.map(row => row.group))].map(name => {
        const items = rows.filter(row => row.group === name)
        return <details className="sub-fold" key={name + query} open={!!query.trim()}>
          <summary>{name || 'Ungrouped'} · {items.length}</summary>
          <div className="table-scroll">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Household</th>
                  <th>Group</th>
                  {FUNCTION_NAV.map((fn) => (
                    <th key={fn.id}>{fn.label}</th>
                  ))}
                  <th>Counted</th>
                </tr>
              </thead>
              <tbody>
                {items.map((person) => (
                  <tr key={person.id}>
                    <td data-label="Household">{person.name}</td>
                    <td data-label="Group">{person.group}</td>
                    {FUNCTION_NAV.map((fn) => (
                      <td key={fn.id} data-label={fn.label}>
                        {listedCount(person, fn.id) || '—'}
                      </td>
                    ))}
                    <td data-label="Counted">{householdSize(person) || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      })}
      <div className="table-scroll"><table className="dash-table">
          <thead><tr>
            <th>Scope</th><th>Households</th>
            {FUNCTION_NAV.map(fn => <th key={fn.id}>{fn.label}</th>)}
            <th>Counted</th>
          </tr></thead>
          <tfoot>
            <tr>
              <th data-label="Household">All households</th>
              <th data-label="Households">{data.people.length}</th>
              {FUNCTION_NAV.map((fn) => {
                const item = data.functions.find((row) => row.id === fn.id)
                const list = guestTotal(data.people, fn.id)
                if (fn.id === 'siddhant' || fn.id === 'shaadi') return <th key={fn.id} data-label={fn.label}>{functionEstimate(data, fn.id)}</th>
                const planned = item ? plannedHeadcount(item, data.people, data) : list
                return (
                  <th key={fn.id} data-label={fn.label}>
                    {item && item.headcountOverride != null ? `${planned} manual` : list}
                  </th>
                )
              })}
              <th data-label="Counted">{counted}</th>
            </tr>
          </tfoot></table></div>
      <p className="hint">Showing {rows.length} households. A household with no named people shows the count from the guest sheet. Siddhant and Shubh Vivah add those counts to named people marked as coming, then add groom’s side. Lava bhujai & Kumram adds those sheet counts the same way. A manual total replaces the list until it is cleared on that function.</p>
    </section>
  )
}

function listedCount(person: Person, key: string): number {
  if (person.members.some((member) => member.name.trim())) return comingCount(person, key)
  const sheet = person.attendance?.[key]
  return typeof sheet === 'number' ? sheet : 0
}

function NamesReport() {
  const { data } = usePlanner()
  const [query, setQuery] = useState('')
  const named = data.people.flatMap((person) =>
    person.members.map((member) => ({
      member,
      person,
      room: data.rooms.find((room) => room.stays.some((stay) => stay.memberId === member.id)),
    })),
  )
  const q = query.trim().toLowerCase()
  const rows = named.filter((row) => `${row.member.name} ${row.person.name} ${row.person.group}`.toLowerCase().includes(q))
  return (
    <section className="panel">
      <div className="panel-bar">
        <h2>Named people</h2>
        <a className="btn ghost tiny" href="#/general/guests/prep">
          Edit guest list
        </a>
      </div>
      <p className="note">{named.length} people have names. Men, women, boys, and girls in a group are counted from those names.</p>
      <div className="search">
        <input className="bare" placeholder="Filter by person or household" value={query} onChange={(event) => setQuery(event.target.value)} />
      </div>
      {rows.length === 0 ? <div className="empty">No named people yet. Open a household and add each person.</div> : null}
      {[...new Set(rows.map(row => row.person.group))].map(name => {
        const items = rows.filter(row => row.person.group === name)
        return <details className="sub-fold" key={name + query} open={!!query.trim()}>
          <summary>{name || 'Ungrouped'} · {items.length}</summary>
          <div className="table-scroll">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Who</th>
                  <th>Household</th>
                  <th>Arrived</th>
                  <th>Group</th>
                  <th>Room</th>
                </tr>
              </thead>
              <tbody>
                {items.map((row) => (
                  <tr key={row.member.id}>
                    <td data-label="Name">{row.member.name}</td>
                    <td data-label="Who">{KIND_LABEL[row.member.kind]}</td>
                    <td data-label="Household">{row.person.name}</td>
                    <td data-label="Arrived">{row.member.arrived ? 'Arrived' : 'Not arrived'}</td>
                    <td data-label="Group">{row.person.group}</td>
                    <td data-label="Room">{row.member.accommodationRequired === false ? 'Not required' : row.room ? (row.room.code || row.room.name) + (reservation(data, row.room.id, row.member) ? ' · Move needed' : '') : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      })}

    </section>
  )
}

function RoomsReport() {
  const { data } = usePlanner()
  const guests = presentGuests(data).filter((guest) => guest.accommodationRequired)
  const assigned = guests.filter((guest) => guest.room && !guest.conflict).length
  const conflicts = guests.filter((guest) => guest.conflict).length
  return (
    <section className="panel">
      <div className="panel-bar">
        <h2>Accommodation</h2>
        <a className="btn ghost tiny" href="#/general/rooms/prep">
          Edit rooms
        </a>
      </div>
      <p className="note">
        {assigned} of {guests.length} guests covered for their full stay · {guests.length - assigned - conflicts} unassigned · {conflicts} need a move.
      </p>
      {data.rooms.map((room) => (
        <details className="sub-fold" key={room.id}>
            <summary>
              {room.code ? `${room.code} · ` : ''}
              {room.name || 'Untitled room'} · {room.stays.length} assigned
            </summary><div>
            {room.stays.length === 0 ? <div className="sub">No one assigned.</div> : null}
            {room.stays.map((stay) => {
              const person = data.people.find((row) => row.id === stay.personId)
              const member = person?.members.find((row) => row.id === stay.memberId)
              const when = member?.arrival || member?.departure
                ? `${member.arrival ? formatDate(member.arrival, true) : '…'} – ${member.departure ? formatDate(member.departure, true) : '…'}`
                : 'No arrival or departure yet'
              return (
                <div className="sub" key={stayKey(stay)}>
                  <strong>{member ? member.name : person?.name ?? 'Removed from the list'}</strong>
                  {member ? ` · ${person?.name}` : stay.memberId ? '' : ' · household'}
                  {' · '}
                  {when}
                  {member && reservation(data, room.id, member) && <strong> · Move needed</strong>}
                  {member ? (member.arrived ? ' · arrived' : ' · not arrived') : ''}
                </div>
              )
            })}
          </div>
        </details>
      ))}
    </section>
  )
}

function clothesFor(people: Person[], row: { personId: string | null; memberId: string; personName: string }): string {
  const who = assignmentLabel(people, row.personId, row.memberId, row.personName)
  return [who.family, who.person].filter(Boolean).join(' · ') || '—'
}

function ClothesReport() {
  const { data } = usePlanner()
  const counts = statusCounts(
    data.kapda.map((row) => ({
      id: row.id,
      area: 'Clothes',
      name: row.garment,
      detail: '',
      status: row.status,
      href: '#/general/clothes',
    })),
  )
  const garments = [...new Set(data.kapda.map((row) => row.garment || 'Other'))]
  return (
    <section className="panel">
      <div className="panel-bar">
        <h2>Clothes</h2>
        <a className="btn ghost tiny" href="#/general/clothes">
          Edit clothes
        </a>
      </div>
      <div className="stats">
        <div className="stat">
          <b>{counts.done}</b>
          <span>Done</span>
        </div>
        <div className="stat">
          <b>{counts.progress}</b>
          <span>In progress</span>
        </div>
        <div className="stat">
          <b>{counts.open}</b>
          <span>Not done</span>
        </div>
      </div>
      {garments.map(name => {
        const items = data.kapda.filter(row => (row.garment || 'Other') === name)
        const qty = items.reduce((sum,row) => sum + (row.quantity ?? 0),0)
        return <details className="sub-fold" key={name}>
          <summary>{name} · {items.length} entries · {qty} pieces</summary>
          <div className="table-scroll">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Garment</th>
                  <th>For</th>
                  <th>Qty</th>
                  <th>Given</th>
                  <th>Status</th>
                  <th>Notes</th>
                </tr>
              </thead>
              <tbody>
                {items.map((row) => (
                  <tr key={row.id}>
                    <td data-label="Garment">{row.garment || '—'}</td>
                    <td data-label="For">{clothesFor(data.people, row)}</td>
                    <td data-label="Qty">{row.quantity ?? '—'}</td>
                    <td data-label="Given">{row.given ? 'Given' : 'Not given'}</td>
                    <td data-label="Status">
                      <span className={`pill ${PILL[row.status]}`}>{STATUS_LABEL[row.status]}</span>
                    </td>
                    <td data-label="Notes">{row.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      })}

    </section>
  )
}

function FoodReport() {
  const { data } = usePlanner()
  const menus = data.halwai.days.filter((day) => day.date <= planningEnd)
  return (
    <>
      <Daily />
      <details className="panel home-fold"><summary>Menus</summary>
        <div className="panel-bar">
          <a className="btn ghost tiny" href="#/general/food/prep">
            Edit food
          </a>
        </div>
        <p className="note">
          Cook booked {data.halwai.from ? formatDate(data.halwai.from) : 'from an open date'}
          {data.halwai.to ? ` to ${formatDate(data.halwai.to)}` : ''}. {menus.length} menu days through {formatDate(planningEnd)}.
        </p>
        {menus.length === 0 ? <div className="empty">No menu days yet.</div> : null}
        {menus.map((day) => {
          const planned = mealHeadcount(data, day.date, false)
          const actual = mealHeadcount(data, day.date, true)
          return (
            <details className="sub-fold" key={day.id}>
                <summary>{day.date ? formatDate(day.date) : 'Date open'}</summary><div>
                <div className="sub">Daily estimate · {dailyPlan(data, day.date).total} guests</div>
                <div className="sub">On travel dates · {eatingSummary(planned)}</div>
                <div className="sub">Actual: {eatingSummary(actual)}</div>
                {(day.meals ?? []).length === 0 ? <p>{day.menu || 'Menu not written yet.'}</p> : null}
                {(day.meals ?? []).map((meal) => (
                  <p key={meal.id}>
                    <strong>{meal.meal || 'Meal'} · {mealLabel(dailyPlan(data, day.date), meal)}</strong>
                    {meal.items.length ? ` — ${meal.items.join(', ')}` : ''}
                  </p>
                ))}
              </div>
            </details>
          )
        })}
      </details>
      <details className="panel home-fold"><summary>Snacks</summary>
        <div className="panel-bar">
          <a className="btn ghost tiny" href="#/siddhant/prep">
            Edit snacks
          </a>
        </div>
        <div className="table-scroll">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Quantity</th>
                <th>Status</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {data.siddhant.snacks.map((item) => (
                <tr key={item.id}>
                  <td data-label="Item">{item.name}</td>
                  <td data-label="Quantity">{item.quantity || '—'}</td>
                  <td data-label="Status">
                    <span className={`pill ${PILL[item.status]}`}>{STATUS_LABEL[item.status]}</span>
                  </td>
                  <td data-label="Notes">{item.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  )
}

function TasksReport() {
  const { data } = usePlanner()
  const [filter, setFilter] = useState<'all' | TriStatus>('all')
  const rows = taskRows(data).filter((row) => filter === 'all' || row.status === filter)
  const counts = statusCounts(taskRows(data))
  const areas = [...new Set(rows.map((row) => row.area))]
  return (
    <section className="panel">
      <h2>Tasks and purchases</h2>
      <div className="stats">
        <div className="stat">
          <b>{counts.done}</b>
          <span>Done</span>
        </div>
        <div className="stat">
          <b>{counts.progress}</b>
          <span>In progress</span>
        </div>
        <div className="stat">
          <b>{counts.open}</b>
          <span>Not done</span>
        </div>
      </div>
      <div className="chips">
        {(['all', 'not-done', 'in-progress', 'done'] as const).map((value) => (
          <button type="button" key={value} className={`chip ${filter === value ? 'on' : ''}`} onClick={() => setFilter(value)}>
            {value === 'all' ? 'All' : STATUS_LABEL[value]}
          </button>
        ))}
      </div>
      {areas.map((area) => (
        <details className="sub-fold" key={area}>
          <summary>{area} · {rows.filter(row => row.area === area).length}</summary>
          {rows
            .filter((row) => row.area === area)
            .map((row) => (
              <div className="row" key={row.id}>
                <div>
                  <strong>{row.name}</strong>
                  {row.detail ? <div className="sub">{row.id.startsWith('venue-') && row.detail !== 'Venue not set'
                    ? <VenueLink venue={row.detail} full /> : row.detail}</div> : null}
                </div>
                <div className="row-actions">
                  <span className={`pill ${PILL[row.status]}`}>{STATUS_LABEL[row.status]}</span>
                  <a className="btn ghost tiny" href={row.href}>
                    Edit
                  </a>
                </div>
              </div>
            ))}
        </details>
      ))}
      {rows.length === 0 ? <div className="empty">Nothing in this status.</div> : null}
    </section>
  )
}
