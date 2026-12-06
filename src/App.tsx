import { useEffect } from 'react'
import { PlannerProvider } from './store'
import { useRoute } from './ui'
import { CardsPage, HalwaiPage, SamanPage, TentPage } from './views/Prep'
import { FunctionPage } from './views/FunctionPage'
import { Home } from './views/Home'
import { InvitesPage } from './views/Invites'
import { KapdaPage } from './views/Kapda'
import { PeoplePage } from './views/People'
import { RoomsPage } from './views/Rooms'
import { SiddhantPage } from './views/Siddhant'
import type { FunctionId } from './types'

const FUNCTION_ROUTES: FunctionId[] = ['mehendi', 'haldi', 'sangeet', 'lava', 'shaadi']

export function App() {
  return (
    <PlannerProvider>
      <Shell />
    </PlannerProvider>
  )
}

function Shell() {
  const route = useRoute()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [route])

  return (
    <div className="app">
      <div className="topband" />
      <main className="wrap">{page(route)}</main>
    </div>
  )
}

function page(route: string) {
  const path = route.replace(/^\//, '')
  if (!path) return <Home />
  if (path === 'siddhant') return <SiddhantPage />
  if (FUNCTION_ROUTES.includes(path as FunctionId)) return <FunctionPage id={path as Exclude<FunctionId, 'siddhant'>} />
  if (path === 'people') return <PeoplePage />
  if (path === 'kapda') return <KapdaPage />
  if (path === 'halwai') return <HalwaiPage />
  if (path === 'rooms') return <RoomsPage />
  if (path === 'invites') return <InvitesPage />
  if (path === 'saman') return <SamanPage />
  if (path === 'tent') return <TentPage />
  if (path === 'cards') return <CardsPage />
  return <Home />
}
