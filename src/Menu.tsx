import { useState } from 'react'
import { FUNCTION_NAV, REPORT_NAV } from './routes'

interface NavNode {
  id: string
  label: string
  href?: string
  children?: NavNode[]
}

const MENU: NavNode[] = [
  { id: 'home', label: 'Home', href: '#/' },
  { id: 'day', label: 'Day at a glance', href: '#/day' },
  ...FUNCTION_NAV.map((fn) => ({
    id: fn.id,
    label: fn.label,
    children: [
      { id: `${fn.id}-overview`, label: 'Overview', href: `#/${fn.slug}` },
      { id: `${fn.id}-prep`, label: 'Preparation', href: `#/${fn.slug}/prep` },
    ],
  })),
  {
    id: 'general',
    label: 'General',
    children: [
      { id: 'general-overview', label: 'Overview', href: '#/general' },
      { id: 'activities', label: 'Activities & owners', href: '#/general/activities' },
      { id: 'groom', label: 'Groom purchases', href: '#/general/groom' },
      {
        id: 'food',
        label: 'Food',
        children: [
          { id: 'food-overview', label: 'Overview', href: '#/general/food' },
          { id: 'food-prep', label: 'Preparation', href: '#/general/food/prep' },
        ],
      },
      {
        id: 'guests',
        label: 'Guest list',
        children: [
          { id: 'guests-overview', label: 'Overview', href: '#/general/guests' },
          { id: 'guests-prep', label: 'Preparation', href: '#/general/guests/prep' },
        ],
      },
      {
        id: 'rooms',
        label: 'Accommodation',
        children: [
          { id: 'rooms-overview', label: 'Overview', href: '#/general/rooms' },
          { id: 'rooms-prep', label: 'Preparation', href: '#/general/rooms/prep' },
        ],
      },
      {
        id: 'clothes',
        label: 'Clothes',
        children: [
          { id: 'clothes-overview', label: 'Overview', href: '#/general/clothes' },
          { id: 'clothes-prep', label: 'Preparation', href: '#/general/clothes/prep' },
        ],
      },
      {
        id: 'rituals',
        label: 'Ritual materials',
        children: [
          { id: 'rituals-overview', label: 'Overview', href: '#/general/rituals' },
          { id: 'rituals-prep', label: 'Preparation', href: '#/general/rituals/prep' },
        ],
      },
    ],
  },
  {
    id: 'reports',
    label: 'Reports',
    children: REPORT_NAV.map((report) => ({
      id: `report-${report.id}`,
      label: report.label,
      href: `#/reports/${report.id}`,
    })),
  },
]

function hrefPath(href: string): string {
  return href.replace(/^#\/?/, '')
}

function isCurrent(href: string, path: string): boolean {
  return hrefPath(href) === path
}

function branchActive(node: NavNode, path: string): boolean {
  if (node.href && isCurrent(node.href, path)) return true
  return node.children?.some((child) => branchActive(child, path)) ?? false
}

export function Menu({ path, onNavigate }: { path: string; onNavigate: () => void }) {
  const [manual, setManual] = useState<Record<string, boolean>>({})

  return (
    <nav className="side-nav" aria-label="Planner">
      <p className="side-brand">
        <span className="app-caption">Wedding planning &amp; execution app</span>
        Aditi &amp; Shivesh
      </p>
      <NavList items={MENU} path={path} manual={manual} setManual={setManual} onNavigate={onNavigate} />
    </nav>
  )
}

function NavList({
  items,
  path,
  manual,
  setManual,
  onNavigate,
  nested = false,
}: {
  items: NavNode[]
  path: string
  manual: Record<string, boolean>
  setManual: (next: Record<string, boolean>) => void
  onNavigate: () => void
  nested?: boolean
}) {
  return (
    <ul className={nested ? 'nav-sub' : 'nav-root'}>
      {items.map((item) => {
        const auto = branchActive(item, path)
        const open = auto || manual[item.id] === true
        if (item.children) {
          return (
            <li key={item.id}>
              <button
                type="button"
                className="nav-link"
                aria-expanded={open}
                onClick={() => setManual({ ...manual, [item.id]: !open })}
              >
                <span>{item.label}</span>
                <span className="chev" aria-hidden="true">
                  {open ? '▾' : '▸'}
                </span>
              </button>
              {open ? (
                <NavList items={item.children} path={path} manual={manual} setManual={setManual} onNavigate={onNavigate} nested />
              ) : null}
            </li>
          )
        }
        return (
          <li key={item.id}>
            <a className={`nav-link ${item.href && isCurrent(item.href, path) ? 'on' : ''}`} href={item.href} onClick={onNavigate}>
              {item.label}
            </a>
          </li>
        )
      })}
    </ul>
  )
}
