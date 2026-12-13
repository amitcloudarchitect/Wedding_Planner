import { PageHeader } from '../ui'
import { GeneralNav } from './DayPlan'

const SECTIONS = [
  ['Activities & owners', '#/general/activities'],
  ['Groom purchases', '#/general/groom'],
  ['Food', '#/general/food'],
  ['Guest list', '#/general/guests'],
  ['Accommodation', '#/general/rooms'],
  ['Clothes', '#/general/clothes'],
  ['Ritual materials', '#/general/rituals'],
] as const

export function GeneralOverview() {
  return (
    <>
      <PageHeader hindi="सामान्य" english="General" />
      <GeneralNav current="overview" />
      <section className="panel">
        <h2>The plan</h2>
        <ul className="open-list">
          {SECTIONS.map(([label, href]) => (
            <li key={href}>
              <a href={href}>{label}</a>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
