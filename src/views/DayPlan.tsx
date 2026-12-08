import { assignedGuests, bedSummary, eatingSummary, mealHeadcount, presentGuests, travelSpan } from '../derive'
import { formatDate } from '../format'
import { usePlanner } from '../store'

export function DayPlan({ mode }: { mode: 'eat' | 'stay' | 'both' }) {
  const { data } = usePlanner()
  const guests = presentGuests(data)
  const dated = guests.filter((guest) => guest.arrival || guest.departure)
  const days = travelSpan(guests)

  return (
    <section className="panel">
      <h2>{mode === 'eat' ? 'Who is eating' : mode === 'stay' ? 'Who is staying' : 'Days from arrival to departure'}</h2>
      <p className="note">
        Planned follows arrival and departure. Actual counts only people marked Arrived. Food is men, women, and kids. Occupied beds are people who already have a room. Function attendance is separate.
      </p>
      {dated.length === 0 ? (
        <p className="note">
          {mode === 'stay'
            ? 'Add an arrival date and a departure date on each guest, then mark Arrived when they are here.'
            : 'Add arrival and departure. Planned meals count those people: men, women, and kids. Actual counts them only after Arrived.'}
        </p>
      ) : (
        <p className="note">
          {dated.length} {dated.length === 1 ? 'guest has' : 'guests have'} travel dates
          {guests.length > dated.length ? `. ${guests.length - dated.length} named ${guests.length - dated.length === 1 ? 'person still needs' : 'people still need'} dates.` : '.'}
        </p>
      )}
      {days.map((date) => (
        <article className="person-card" key={date}>
          <div>
            <h3>{formatDate(date)}</h3>
            {mode !== 'stay' ? (
              <>
                <div className="sub">Planned: {eatingSummary(mealHeadcount(data, date, false))}</div>
                <div className="sub">Actual: {eatingSummary(mealHeadcount(data, date, true))}</div>
              </>
            ) : null}
            {mode !== 'eat' ? (
              <>
                <div className="sub">Planned: {bedSummary(assignedGuests(data, date, false))}</div>
                <div className="sub">Actual: {bedSummary(assignedGuests(data, date, true))}</div>
              </>
            ) : null}
          </div>
        </article>
      ))}
    </section>
  )
}

export function GeneralNav({ current }: { current: 'overview' | 'food' | 'guests' | 'rooms' | 'clothes' | 'rituals' }) {
  const items = [
    ['overview', 'Overview', '#/general'],
    ['food', 'Food', '#/general/food'],
    ['guests', 'Guest list', '#/general/guests'],
    ['rooms', 'Accommodation', '#/general/rooms'],
    ['clothes', 'Clothes', '#/general/clothes'],
    ['rituals', 'Ritual materials', '#/general/rituals'],
  ] as const
  return (
    <nav className="section-switch" aria-label="General">
      {items.map(([id, label, href]) => (
        <a key={id} className={current === id ? 'on' : ''} href={href}>
          {label}
        </a>
      ))}
    </nav>
  )
}
