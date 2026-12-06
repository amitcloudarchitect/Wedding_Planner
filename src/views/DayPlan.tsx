import { mealHeadcount, presentGuests, presentOn, travelSpan } from '../derive'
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
      {dated.length === 0 ? (
        <p className="note">
          {mode === 'stay'
            ? 'Add an arrival date and a departure date on each guest. Rooms follow those dates.'
            : 'Add arrival and departure, and mark who comes. Meals count those people: men, women, and kids.'}
        </p>
      ) : (
        <p className="note">
          {dated.length} {dated.length === 1 ? 'guest has' : 'guests have'} travel dates
          {guests.length > dated.length ? `. ${guests.length - dated.length} named ${guests.length - dated.length === 1 ? 'person still needs' : 'people still need'} dates.` : '.'}
        </p>
      )}
      {days.map((date) => {
        const here = dated.filter((guest) => presentOn(guest, date))
        const housed = here.filter((guest) => guest.room)
        const waiting = here.filter((guest) => !guest.room)
        return (
          <article className="person-card" key={date}>
            <div>
              <h3>{formatDate(date)}</h3>
              {mode !== 'stay' ? (
                <div className="sub">
                  Eating: {eatingLine(data, date, here.filter((guest) => guest.coming))}
                </div>
              ) : null}
              {mode !== 'eat' ? (
                <div className="sub">
                  Staying: {housed.length === 0 ? 'no one assigned to a room' : housed.map((guest) => `${guest.name} · ${guest.room}`).join(', ')}
                  {waiting.length ? `. Not in a room yet: ${waiting.map((guest) => guest.name).join(', ')}` : ''}
                </div>
              ) : null}
            </div>
          </article>
        )
      })}
    </section>
  )
}

function eatingLine(data: Parameters<typeof mealHeadcount>[0], date: string, guests: { name: string; family: string }[]): string {
  const count = mealHeadcount(data, date)
  const total = count.men + count.women + count.kids
  const summary = `${count.men} men, ${count.women} women, ${count.kids} kids`
  if (total === 0) return `${summary}. Nobody marked as coming has dates covering this day.`
  return `${summary}. ${guests.map((guest) => `${guest.name} (${guest.family})`).join(', ')}`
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
