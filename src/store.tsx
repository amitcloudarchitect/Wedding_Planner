import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { createSeed } from './seed'
import type { PlannerData } from './types'

const KEY = 'aditi-shivesh-vivah-v1'

interface PlannerApi {
  data: PlannerData
  saveError: boolean
  update: (recipe: (draft: PlannerData) => void) => void
  replace: (next: PlannerData) => void
  reset: () => void
}

const PlannerContext = createContext<PlannerApi | null>(null)

function load(): PlannerData {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return createSeed()
    const parsed = JSON.parse(raw) as PlannerData
    if (!parsed || !Array.isArray(parsed.people) || !Array.isArray(parsed.functions)) return createSeed()
    return parsed
  } catch {
    return createSeed()
  }
}

export function PlannerProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<PlannerData>(load)
  const [saveError, setSaveError] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(data))
      setSaveError(false)
    } catch {
      setSaveError(true)
    }
  }, [data])

  const api: PlannerApi = {
    data,
    saveError,
    update: (recipe) => {
      setData((current) => {
        const draft = structuredClone(current)
        recipe(draft)
        return draft
      })
    },
    replace: (next) => setData(next),
    reset: () => setData(createSeed()),
  }

  return <PlannerContext.Provider value={api}>{children}</PlannerContext.Provider>
}

export function usePlanner(): PlannerApi {
  const ctx = useContext(PlannerContext)
  if (!ctx) throw new Error('usePlanner must be used inside PlannerProvider')
  return ctx
}
