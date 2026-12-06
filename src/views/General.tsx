import { presentGuests } from '../derive'
import { usePlanner } from '../store'
import { PageHeader } from '../ui'
import { DayPlan, GeneralNav } from './DayPlan'

export function GeneralOverview() {
  const { data } = usePlanner()
  const guests = presentGuests(data)
  const dated = guests.filter((guest) => guest.arrival || guest.departure).length
  return (
    <>
      <PageHeader
        hindi="सामान्य"
        english="General"
        lede="Overview of the whole marriage. Preparation holds food, the guest list, accommodation, clothes, and the ritual materials."
      />
      <GeneralNav current="overview" />
      <section className="panel">
        <h2>Guests</h2>
        <div className="stats">
          <div className="stat">
            <b>{guests.length}</b>
            <span>Named people</span>
          </div>
          <div className="stat">
            <b>{dated}</b>
            <span>With arrival or departure</span>
          </div>
          <div className="stat">
            <b>{guests.length - dated}</b>
            <span>Still need dates</span>
          </div>
        </div>
      </section>
      <DayPlan mode="both" />
    </>
  )
}
