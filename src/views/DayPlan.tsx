import { PLANNING_NAV } from '../routes'

export function PlanningNav({ current }: { current: typeof PLANNING_NAV[number]['id'] }) {
  return (
    <nav className="section-switch" aria-label="Planning">
      {PLANNING_NAV.map(({ id, label }) => (
        <a key={id} className={current === id ? 'on' : ''} href={'#/general/' + id}>{label}</a>
      ))}
    </nav>
  )
}

export function SectionTabs({ base, part }: { base: string; part: 'overview' | 'prep' }) {
  return (
    <nav className="part-switch" aria-label="Overview or preparation">
      <a className={part === 'overview' ? 'on' : ''} href={`#/${base}`}>
        Overview
      </a>
      <a className={part === 'prep' ? 'on' : ''} href={`#/${base}/prep`}>
        Manage
      </a>
    </nav>
  )
}

export function GeneralNav({ current }: { current: 'overview' | 'activities' | 'groom' | 'food' | 'guests' | 'rooms' | 'clothes' | 'rituals' }) {
  const items = [
    ['overview', 'Overview', '#/general'],
    ['activities', 'Activities & owners', '#/general/activities'],
    ['groom', 'Gifts for the Groom', '#/general/groom'],
    ['food', 'Food', '#/general/food/prep'],
    ['guests', 'Guest list', '#/general/guests'],
    ['rooms', 'Accommodation', '#/general/rooms/prep'],
    ['clothes', 'Clothes', '#/general/clothes/prep'],
    ['rituals', 'Ritual materials', '#/general/rituals/prep'],
  ] as const
  return (
    <nav className="section-switch" aria-label="Preparation">
      {items.map(([id, label, href]) => (
        <a key={id} className={current === id ? 'on' : ''} href={href}>
          {label}
        </a>
      ))}
    </nav>
  )
}
