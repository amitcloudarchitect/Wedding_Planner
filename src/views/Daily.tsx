import { teamCount } from '../spaces'
import { dailyPlan, defaultBatches, planningDates, withBuffer } from '../derive'
import { formatDate } from '../format'
import { usePlanner } from '../store'
import { NumberField } from '../ui'

export function Daily({ expanded = false }: { expanded?: boolean }) {
  const { data } = usePlanner()
  return (
    <details className="panel home-fold" open={expanded}>
      <summary>Daily guest counts</summary>
      <p className="hint">Guests include visitors and people staying through the day. Food, chairs and linen include 10% extra, rounded up. Function estimates are separate and should not be added together.</p>
      {planningDates(data).map((date) => {
        const day = dailyPlan(data, date)
        return <details className="daily-row" data-date={date} key={date}>
          <summary>
            <strong>{formatDate(date, true)}</strong>
            <span>{day.total} guests{day.teams.length > 0 && <small style={{display: 'block'}}>+ {teamCount(day.teams)} crew</small>}</span><span>{day.beds} beds</span>
          </summary>
          <div className="daily-body">
            <div>{day.named} named · {day.households} from household counts · {day.groom} groom’s side</div>
            {day.teams.length > 0 && <div className="room-current">
              {day.teams.map((team) => team.role + ' × ' + team.count).join(' · ')}
              <div>Crew included in supplies · {day.crewMeals} dining · {day.crewBeds} overnight</div>
            </div>}
            {day.events.map((event) => <div key={event.id}>{event.name} · {event.count} guests · {withBuffer(event.count)} portions</div>)}
            <div>Home food · {day.diners} diners · {day.portions} portions per meal</div>
            <div>Dining in {day.batches} {day.batches === 1 ? 'batch' : 'batches'} · {day.seats} chairs · {day.tables} tables</div>
            <div>Overnight · {day.assigned} covered · {day.beds - day.assigned} still needed</div>
            <div>Bed sheets, blankets and pillows · {day.linen} each</div>
          </div>
        </details>
      })}
      <p className="hint">Each named guest counts once a day. For unnamed guests we use each household’s largest count that day. A larger event estimate raises the daily total. Departure day includes food but excludes that night’s bed.</p>
      <div className="guest-tools">
        <a href="#/general/food">Food</a>
        <a href="#/general/rooms/prep">Accommodation</a>
        <a href="#/vivah/tent">Tent & linen</a>
      </div>
    </details>
  )
}

export function SupplyNeeds() {
  const { data, update } = usePlanner()
  const tent = data.tent
  const days = planningDates(data).filter((date) => (!tent.from || date >= tent.from) && (!tent.to || date <= tent.to))
    .map((date) => dailyPlan(data, date))
  const linen = Math.max(0, ...days.map((day) => day.linen))
  const items = [
    ['Chairs', 'chairs', Math.max(0, ...days.map((day) => day.seats))],
    ['Dining tables', 'tables', Math.max(0, ...days.map((day) => day.tables))],
    ['Bed sheets', 'bedSheets', linen], ['Blankets', 'blankets', linen], ['Pillows', 'pillows', linen],
  ] as const
  return <>
    <NumberField label="Dining batches" value={tent.diningBatches ?? defaultBatches}
      onChange={(n) => update((plan) => { plan.tent.diningBatches = n ? Math.max(1, Math.floor(n)) : null })} />
    <NumberField label="Seats per dining table (default 6)" value={tent.seatsPerTable ?? null}
      onChange={(n) => update((plan) => { plan.tent.seatsPerTable = n ? Math.max(1, Math.floor(n)) : null })} />
    <h3>Peak requirements</h3>
    <p className="hint">Home seating is divided across dining batches. Every overnight guest, including each child, needs a separate bed and linen set. Chairs and linen include 10% extra. Tables are rounded up to seat everyone in a batch. Enter the quantities arranged below.</p>
    {!days.length && <p role="alert">No planned dates in this range.</p>}
    <div className="grid-2">
      {items.map(([label, key, need]) => (
        <NumberField key={key} label={label} value={tent[key] ?? null}
          hint={days.length ? `Need ${need} · ${tent[key] == null ? 'Quantity not entered' : need > tent[key]! ? (need - tent[key]!) + ' short' : 'Covered'}` : undefined}
          onChange={(n) => update((plan) => { plan.tent[key] = n })} />
      ))}
    </div>
  </>
}
