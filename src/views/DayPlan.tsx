import { eatingSummary, mealHeadcount, presentGuests, presentOn, travelSpan } from '../derive'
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
        Eating and occupied beds count named guests marked arrived whose stay covers that day. If nobody has arrived, the day shows 0. Function attendance is who is expected, and it is not this count.
      </p>
      {dated.length === 0 ? (
        <p className="note">
          {mode === 'stay'
            ? 'Add an arrival date and a departure date on each guest, then mark Arrived when they are here.'
            : 'Add arrival and departure, then mark Arrived. Meals count those people: men, women, and kids.'}
        </p>
      ) : (
        <p className="note">
          {dated.length} {dated.length === 1 ? 'guest has' : 'guests have'} travel dates
          {guests.length > dated.length ? `. ${guests.length - dated.length} named ${guests.length - dated.length === 1 ? 'person still needs' : 'people still need'} dates.` : '.'}
        </p>
      )}
      {days.map((date) => {
        const here = dated.filter((guest) => guest.arrived && presentOn(guest, date))
        const housed = here.filter((guest) => guest.room)
        const waiting = here.filter((guest) => !guest.room)
        return (
          <article className="person-card" key={date}>
            <div>
              <h3>{formatDate(date)}</h3>
              {mode !== 'stay' ? <div className="sub">Eating: {eatingSummary(mealHeadcount(data, date))}</div> : null}
              {mode !== 'eat' ? <div className="sub">Staying: {stayingLine(housed, waiting)}</div> : null}
            </div>
          </article>
        )
      })}
    </section>
  )
}

function stayingLine(housed: { name: string; room: string }[], waiting: { name: string }[]): string {
  if (housed.length === 0 && waiting.length === 0) return '0 occupied beds · nobody arrived for this day'
  const occupied = housed.length === 0 ? '0 occupied beds' : housed.map((guest) => `${guest.name} · ${guest.room}`).join(', ')
  return waiting.length === 0 ? occupied : `${occupied}. Not in a room yet: ${waiting.map((guest) => guest.name).join(', ')}`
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
