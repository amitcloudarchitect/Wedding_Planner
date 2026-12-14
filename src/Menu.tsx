import { TourButton } from './Tour'
import { usePlanner } from './store'
import { useState } from 'react'
import { FUNCTION_NAV, PLANNING_NAV, REPORT_NAV } from './routes'

const icons: Record<string,string> = {
  home: 'M3 11 12 3l9 8v10h-6v-7H9v7H3Z',
  day: 'M3 6h18v15H3zM7 3v6m10-6v6M3 11h18M8 16h3',
  functions: 'M12 20C3 20 2 13 2 9q10 1 10 11Zm0 0Q12 10 22 9q0 11-10 11ZM7 10q1-4 5-8 4 4 5 8',
  planning: 'M3 5Q8 3 12 6q4-3 9-1v15q-5-2-9 1-4-3-9-1ZM12 6v15',
  general: 'M8 5H4v16h16V5h-4M8 3h8v5H8ZM8 14l3 3 5-6',
  reports: 'M3 21h18M5 17v-6h3v6Zm6 0V4h3v13Zm6 0V8h3v9Z',
}

function MenuIcon({ id }: { id: string }) {
  return <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinejoin="round" strokeLinecap="round"><path d={icons[id]}/></svg>
}

interface NavNode {
  id: string
  label: string
  href?: string
  children?: NavNode[]
}

const MENU: NavNode[] = [
  { id: 'home', label: 'Home', href: '#/' },
  { id: 'day', label: 'Day at a glance', href: '#/day' },
  {
    id: 'functions',
    label: 'Functions',
    children: [
      { id: 'all-functions', label: 'All functions', href: '#/functions' },
      ...FUNCTION_NAV.map(fn => ({ id: fn.id, label: fn.label, href: `#/${fn.slug}` })),
    ],
  },
  {
    id: 'planning',
    label: 'Planning',
    children: PLANNING_NAV.map(item => ({ ...item, href: '#/general/' + item.id })),
  },
  {
    id: 'general',
    label: 'Preparation',
    children: [
      { id: 'general-overview', label: 'Overview', href: '#/general' },
      ...FUNCTION_NAV.map(fn => ({ id: fn.id + '-prep', label: fn.label, href: `#/${fn.slug}/prep` })),
      { id: 'activities', label: 'Activities & owners', href: '#/general/activities' },
      { id: 'groom', label: 'Gifts for the Groom', href: '#/general/groom' },
      {
        id: 'guests',
        label: 'Guest list',
        children: [
          { id: 'guests-overview', label: 'Overview', href: '#/general/guests' },
          { id: 'guests-prep', label: 'Manage', href: '#/general/guests/prep' },
        ],
      },
      ...PLANNING_NAV.map(item => ({ ...item, href: '#/general/' + item.id + '/prep' })),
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
  const { data } = usePlanner()
  const [manual, setManual] = useState<Record<string, boolean>>({})

  return (
    <nav className="side-nav" aria-label="Planner">
      <p className="side-brand">
        <span>{data.couple.bride} <em>weds</em> {data.couple.groom}</span>
      </p>
      <NavList items={MENU} path={path} manual={manual} setManual={setManual} onNavigate={onNavigate} />
      <TourButton />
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
        const open = manual[item.id] ?? auto
        if (item.children) {
          return (
            <li key={item.id}>
              <button
                type="button"
                className="nav-link"
                aria-expanded={open}
                onClick={() => setManual({ ...manual, [item.id]: !open })}
              >
                {!nested && <MenuIcon id={item.id} />}<span>{item.label}</span>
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
              {!nested && <MenuIcon id={item.id} />}{item.label}
            </a>
          </li>
        )
      })}
    </ul>
  )
}
