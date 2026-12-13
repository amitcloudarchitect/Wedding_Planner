import { dailyPlan, planningDates } from '../derive'
import { formatDate } from '../format'
import { usePlanner } from '../store'
import { NumberField } from '../ui'

export function Daily({ expanded = false }: { expanded?: boolean }) {
  const { data } = usePlanner()
  return (
    <details className="panel home-fold" open={expanded}>
      <summary>Daily guest counts</summary>
      <p className="hint">Guests include visitors and people staying through the day. Open a date for food, seating and overnight needs.</p>
      {planningDates(data).map((date) => {
        const day = dailyPlan(data, date)
        return <details className="daily-row" key={date}>
          <summary>
            <strong>{formatDate(date, true)}</strong>
            <span>{day.total} guests</span><span>{day.beds} beds</span>
          </summary>
          <div className="daily-body">
            <div>{day.named} named · {day.households} from household counts · {day.groom} groom’s side</div>
            {day.events.map((event) => <div key={event.id}>{event.name} · {event.count}</div>)}
            <div>Food · {day.present} on travel dates. Plan separately for each function above.</div>
            <div>Home dining · {day.seats} chairs · {day.tables} tables</div>
            <div>Overnight · {day.assigned} covered · {day.beds - day.assigned} still needed</div>
            <div>Bed sheets, blankets and pillows · {day.beds} each</div>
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
  const beds = Math.max(0, ...days.map((day) => day.beds))
  const items = [
    ['Chairs', 'chairs', Math.max(0, ...days.map((day) => day.seats))],
    ['Dining tables', 'tables', Math.max(0, ...days.map((day) => day.tables))],
    ['Bed sheets', 'bedSheets', beds], ['Blankets', 'blankets', beds], ['Pillows', 'pillows', beds],
  ] as const
  return <>
    <NumberField label="Seats per dining table (default 6)" value={tent.seatsPerTable ?? null}
      onChange={(n) => update((plan) => { plan.tent.seatsPerTable = n ? Math.max(1, Math.floor(n)) : null })} />
    <h3>Peak requirements</h3>
    <p className="hint">For the selected dates, allow one chair per guest at the largest home gathering, and one set of linen per overnight guest, including pending assignments. External venues are separate. Enter quantities arranged below.</p>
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
