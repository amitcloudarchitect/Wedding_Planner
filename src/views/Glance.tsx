import { useEffect, useState } from 'react'
import { dailyPlan, mealLabel, presentGuests } from '../derive'
import { formatDate, STATUS_LABEL } from '../format'
import { functionSlug } from '../routes'
import { roomUses, teamCount } from '../spaces'
import { taskRows } from '../status'
import { usePlanner } from '../store'
import { VenueLink } from '../VenueLink'

function shift(date: string, delta: number) {
  const next = new Date(date + 'T12:00:00Z')
  next.setUTCDate(next.getUTCDate() + delta)
  return next.toISOString().slice(0,10)
}

export function Glance() {
  const { data } = usePlanner()
  const wedding = data.functions.find(f => f.id === 'shaadi')?.date || '2027-02-22'
  const [date, setDate] = useState(() => sessionStorage.getItem('glance-day') || wedding)
  useEffect(() => { sessionStorage.setItem('glance-day', date) }, [date])
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented ||
        (e.target instanceof Element && e.target.closest('input,select,textarea,[contenteditable]'))) return
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
      e.preventDefault()
      setDate(d => shift(d, e.key === 'ArrowLeft' ? -1 : 1))
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  const day = dailyPlan(data,date)
  const guests = presentGuests(data)
  const functions = data.functions.filter(f => f.date === date)
  const names = functions
    .filter(f => f.id !== 'shaadi')
    .sort((a,b) => Number(b.id === 'haldi') - Number(a.id === 'haldi'))
    .map(f => f.id === 'lava' ? 'Kumram' : f.nameEnglish)
  const extras = data.extraEvents.filter(e => e.date === date && e.id !== 'sheetCombined').map(e => e.label)
  const isWedding = functions.some(f => f.id === 'shaadi')
  const title = isWedding ? 'Wedding day' : names.length
    ? names.join(' & ').replace(/ day$/i, '') + ' day'
    : extras.join(' & ') || 'No functions scheduled'
  const additional = isWedding ? [...names, ...extras] : names.length ? extras : []
  const meals = data.halwai.days.filter(d => d.date === date)
  const spaces = roomUses(data).filter(s => (!s.from || s.from <= date) && (!s.to || s.to >= date))
  const tasks = taskRows(data)
  const pending = tasks.filter(t => t.status !== 'done' && functions.some(f =>
    t.href.split('/')[1] === functionSlug(f.id) ||
    (t.area === 'Ritual materials' && data.rituals.some(r => r.id === t.id && r.functionId === f.id))))
  const actions = [
    ...(data.activities ?? []).map(a => ({...a, section:'activities'})),
    ...(data.groomItems ?? []).map(a => ({...a, section:'groom'})),
  ]
  const scheduled = actions.filter(a => a.date === date)
  const undated = actions.filter(a => !a.date && a.status !== 'done')
  const missing = day.beds - day.assigned
  const action = (a: typeof actions[number]) => <div className="gl-line" key={a.id}>
    <a href={'#/general/'+a.section+'?edit='+encodeURIComponent(a.id)}>{a.name}</a>
    <div>{a.owner || 'Unassigned'} · {a.section === 'activities' ? STATUS_LABEL[a.status] :
      a.status === 'done' ? 'Given' : a.status === 'in-progress' ? 'Purchased, awaiting handover' : 'To purchase'}</div>
    {a.notes && <small>{a.notes}</small>}
  </div>
  return <div className="glance">
    <header className="gl-head">
      <h1>Day at a glance</h1>
      <div className="gl-picker">
        <button className="btn ghost" aria-label="Previous day" onClick={() => setDate(shift(date,-1))}>←</button>
        <div aria-live="polite"><small>{new Date(date+'T12:00:00').toLocaleDateString('en-IN',{weekday:'long'})}</small>
          <div>{formatDate(date)}</div></div>
        <button className="btn ghost" aria-label="Next day" onClick={() => setDate(shift(date,1))}>→</button>
      </div>
      <input aria-label="Choose date" type="date" value={date} onChange={e => { if(e.target.value) setDate(e.target.value) }} />
      <div className="gl-occasion" aria-live="polite">
        <strong>{title}</strong>
        {additional.length > 0 && <div>{additional.join(' · ')}</div>}
      </div>
    </header>
    <div className="gl-stats">
      <a href="#/general/guests"><b>{day.total}</b>Expected guests</a>
      <a href="#/general/food/prep"><b>{day.diners}</b>Home diners</a>
      <a href="#/general/rooms/prep"><b>{day.assigned} / {day.beds}</b>Beds assigned</a>
      <a href="#/general/rooms/prep"><b>{teamCount(day.teams)}</b>Helpers &amp; crew</a>
    </div>
    {missing > 0 && <p className="gl-alert"><a href="#/general/rooms/prep">Assign {missing} more {missing === 1 ? 'bed' : 'beds'} for tonight →</a></p>}
    <div className="gl-grid">
      <section className="panel"><h2>Functions</h2>
        {!day.events.length && <p>No functions scheduled.</p>}
        {day.events.map(event => {
          const f = functions.find(fn => fn.id === event.id)
          return <div className="gl-line" key={event.id}>
            {f ? <a href={'#/'+functionSlug(f.id)}>{event.name}</a> : event.name} · {event.count} guests
            {f && <div>{f.time}{f.venue && <> · <VenueLink venue={f.venue}/></>}</div>}
          </div>
        })}
        {date === wedding && data.schedule.map(s => <div key={s.id}>{s.time} · {s.label}</div>)}
      </section>
      <section className="panel"><h2>Activities &amp; owners</h2>
        {scheduled.length ? scheduled.map(action) : <p>No dated activities or gifts for the groom.</p>}
        <p><a href="#/general/activities">Manage activities</a> · <a href="#/general/groom">Gifts for the Groom</a></p>
        {undated.length > 0 && <details><summary>Undated open items ({undated.length})</summary>{undated.map(action)}</details>}
      </section>
    </div>
    <details className="panel home-fold"><summary>Pending function tasks ({pending.length})</summary>
      {pending.length === 0 && <p>No open tasks linked to today’s functions.</p>}
      {pending.map(t => <div key={t.id} className="gl-line"><a href={t.href}>{t.name}</a> · {t.area} · {STATUS_LABEL[t.status]}</div>)}
    </details>
    <div className="gl-grid">
      <section className="panel"><h2>Food &amp; seating</h2>
        <p>{day.portions} home portions with 10% extra · {day.crewMeals} crew included in diners</p>
        <p>{day.batches} batches · {day.seats} chairs · {day.tables} tables</p>
        {!meals.length && <p>No menu saved.</p>}
        {meals.map(m => <div key={m.id}>{m.menu}{m.meals.map(item => <details key={item.id} className="gl-line">
          <summary>{item.meal} · {mealLabel(day,item)}</summary>{item.items.join(', ') || 'No dishes listed'}
        </details>)}</div>)}
        <a href="#/general/food/prep">Plan meals →</a>
      </section>
      <section className="panel"><h2>Travel &amp; accommodation</h2>
        <p>{day.present} guests present by travel dates · {day.crewBeds} crew staying overnight</p>
        {(['arrival','departure'] as const).map(key => {
          const list = guests.filter(g => g[key] === date)
          return <details key={key} className="gl-line"><summary>{key === 'arrival' ? 'Arrivals' : 'Departures'} ({list.length})</summary>
            {list.map(g => <div key={g.memberId}>{g.name} · {g.room || (g.accommodationRequired ? 'Room pending' : 'Day guest')}</div>)}</details>
        })}
        <p>{day.linen} each of sheets, blankets and pillows with 10% extra</p>
        <a href="#/general/rooms/prep">Manage rooms →</a>
      </section>
    </div>
    <details className="panel home-fold"><summary>Reserved spaces &amp; crew</summary>
      {spaces.map(s => <div className="gl-line" key={s.id}>{data.rooms.find(r => r.id === s.roomId)?.name || s.space} · {s.purpose}</div>)}
      {day.teams.map(t => <div key={t.id}>{t.role} × {t.count} · {t.workspace || (t.workRoomId ? 'Dedicated room' : 'No workspace specified')}</div>)}
      <a href="#/general/rooms/prep">Manage spaces and teams →</a>
    </details>
  </div>
}
