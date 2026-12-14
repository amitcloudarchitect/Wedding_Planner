import { StartTour, Tour } from './Tour'
import { Ceremonies } from './views/Ceremonies'
import { Glance } from './views/Glance'
import { useCallback, useEffect, useState } from 'react'
import { Menu } from './Menu'
import { canonicalPath, cleanPath, FUNCTION_NAV, PLANNING_NAV } from './routes'
import { PlannerProvider, invitationView } from './store'
import type { FunctionId } from './types'
import { useRoute } from './ui'
import { AskWidget } from './views/Ask'
import { FunctionPage } from './views/FunctionPage'
import { GeneralOverview } from './views/General'
import { Planning } from './views/Planning'
import { Home } from './views/Home'
import { KapdaPage } from './views/Kapda'
import { PeoplePage } from './views/People'
import { HalwaiPage, TentPage } from './views/Prep'
import { ReportsPage } from './views/Reports'
import { RitualsPage } from './views/Rituals'
import { RoomsPage } from './views/Rooms'
import { SiddhantPage } from './views/Siddhant'

const BY_SLUG = new Map(FUNCTION_NAV.map((item) => [item.slug, item.id]))

export function App() {
  return (
    <PlannerProvider>
      <Shell />
    </PlannerProvider>
  )
}

function Shell() {
  const route = useRoute()
  const [base, entry] = route.split('?edit=')
  const path = canonicalPath(base)
  const theme = path.startsWith('reports') ? 'reports' : path === 'day' ? 'day'
    : PLANNING_NAV.some(item => path === 'general/' + item.id) ? 'planning'
    : path.startsWith('general') || path.endsWith('/prep') ? 'preparation' : 'wedding'
  const [tour, setTour] = useState(false)
  const closeTour = useCallback(() => setTour(false), [])
  const [open, setOpen] = useState(false)

  useEffect(() => {
    window.scrollTo(0, 0)
    setOpen(false)
    const current = document.querySelector('.section-switch a.on')
    if (current instanceof HTMLElement) current.scrollIntoView({ inline: 'nearest', block: 'nearest' })
  }, [route])

  useEffect(() => {
    if (!open) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [open])

  return (
    <StartTour.Provider value={() => { setOpen(false); setTour(true) }}>
    <div className="app">
      <div className="topband" />
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <Menu key={path} path={path} onNavigate={() => setOpen(false)} />
      </aside>
      <button type="button" className={`scrim ${open ? 'open' : ''}`} aria-label="Close menu" onClick={() => setOpen(false)} />
      <main className="wrap" data-theme={theme}>
        <button type="button" className="btn tiny menu-toggle" onClick={() => setOpen(true)}>
          Menu
        </button>
        {invitationView && <nav className="invite-back"><a href="./">← Invitation</a><a href="#/">Dashboard</a><span>View only</span></nav>}
        {page(path, entry)}
        <footer className="app-caption">Wedding planning &amp; execution app</footer>
      </main>
      <AskWidget />
    </div>
    {tour && <Tour renderPage={path => page(path, undefined)} close={closeTour} />}
    </StartTour.Provider>
  )
}

function page(path: string, entry?: string) {
  const route = cleanPath(path)
  if (!route) return <Home />
  if (route === 'functions') return <Ceremonies />
  if (route === 'day') return <Glance />
  if (route === 'general/activities' || route === 'general/groom') {
    return <Planning key={route + entry} entry={entry} groom={route === 'general/groom'} />
  }
  if (route === 'reports' || route.startsWith('reports/')) {
    return <ReportsPage section={route.split('/')[1] ?? 'guests'} />
  }
  if (route === 'vivah/tent') return <TentPage />
  if (route === 'general') return <GeneralOverview />
  if (route === 'general/food' || route === 'general/food/prep') return <HalwaiPage part={route.endsWith('/prep') ? 'prep' : 'overview'} />
  if (route === 'general/guests' || route === 'general/guests/prep') return <PeoplePage part={route.endsWith('/prep') ? 'prep' : 'overview'} />
  if (route === 'general/rooms' || route === 'general/rooms/prep') return <RoomsPage part={route.endsWith('/prep') ? 'prep' : 'overview'} />
  if (route === 'general/clothes' || route === 'general/clothes/prep') return <KapdaPage part={route.endsWith('/prep') ? 'prep' : 'overview'} />
  if (route === 'general/rituals' || route === 'general/rituals/prep') return <RitualsPage part={route.endsWith('/prep') ? 'prep' : 'overview'} />
  const [slug, rest] = route.split('/')
  const id = BY_SLUG.get(slug ?? '')
  if (!id) return <Home />
  const part = rest === 'prep' ? 'prep' : 'overview'
  if (id === 'siddhant') return <SiddhantPage part={part} />
  return <FunctionPage id={id as Exclude<FunctionId, 'siddhant'>} part={part} />
}
