import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { spaceUses } from './spaces'
import { createFoodMenu } from './data/food-menu'
import { createRituals } from './data/rituals'
import { brideSideCount, groupCounts, syncKapda } from './derive'
import { blankAttendance, uid } from './format'
import { blueFunction, createSeed } from './seed'
import type { GuestEstimate, PlannerData } from './types'

const KEY = 'aditi-shivesh-vivah-v1'

interface PlannerApi {
  data: PlannerData
  saveError: boolean
  shared: boolean
  update: (recipe: (draft: PlannerData) => void) => void
  replace: (next: PlannerData) => void
  reset: () => void
}

const PlannerContext = createContext<PlannerApi | null>(null)

export function normalize(input: PlannerData): PlannerData {
  const data = input
  if (!Array.isArray(data.functions)) return createSeed()
  if (!Array.isArray(data.people)) return createSeed()
  if (!data.functions.some((fn) => fn.id === 'blue')) {
    const blue = blueFunction()
    const lava = data.functions.findIndex((fn) => fn.id === 'lava')
    if (lava >= 0) data.functions.splice(lava, 0, blue)
    else data.functions.push(blue)
  }
  const shaadi = data.functions.find((fn) => fn.id === 'shaadi')
  if (shaadi && shaadi.nameEnglish === 'Vivah') shaadi.nameEnglish = 'Shubh Vivah'
  const lavaFn = data.functions.find((fn) => fn.id === 'lava')
  if (lavaFn && lavaFn.nameEnglish === 'Lava Bhujai') lavaFn.nameEnglish = 'Lava bhujai & Kumram'
  const blue = data.functions.find((fn) => fn.id === 'blue')
  if (blue) {
    if (!blue.date) blue.date = '2027-02-22'
    if (!blue.time) blue.time = 'Morning'
    if ((blue.note ?? '').startsWith('The online card calls this Timeless')) {
      blue.note = 'The morning of the shaadi day, 22 February 2027. Dress is all shades of blue. The card did not name a separate venue.'
    }
  }
  if (!Array.isArray(data.extraEvents)) data.extraEvents = []
  if (!Array.isArray(data.sangeetPrep)) data.sangeetPrep = []
  if (!Array.isArray(data.lavaPrep)) data.lavaPrep = []
  if (!Array.isArray(data.bluePrep)) data.bluePrep = []
  if (!Array.isArray(data.rooms)) data.rooms = []
  data.spaceUses = spaceUses(data)
  if (!Array.isArray(data.kapda)) data.kapda = []
  for (const row of data.kapda) {
    if (row.memberId == null) row.memberId = ''
    row.given = row.given === true
  }
  const noRoom = new Set<string>()
  for (const person of data.people) {
    if (!Array.isArray(person.members)) person.members = []
    for (const member of person.members) {
      if (!member.attending || typeof member.attending !== 'object') member.attending = {}
      if (!Array.isArray(member.clothes)) member.clothes = []
      if (member.arrival == null) member.arrival = ''
      if (member.departure == null) member.departure = ''
      member.accommodationRequired = member.accommodationRequired !== false
      if (!member.accommodationRequired) noRoom.add(member.id)
      member.arrived = member.arrived === true
    }
    if (!person.attendance || typeof person.attendance !== 'object') person.attendance = blankAttendance()
    else if (!Object.prototype.hasOwnProperty.call(person.attendance, 'blue')) person.attendance.blue = null
    person.side = ''
    const counts = groupCounts(person.members)
    person.adultMale = counts.adultMale
    person.adultFemale = counts.adultFemale
    person.boys = counts.boys
    person.girls = counts.girls
    for (const member of person.members) member.side = ''
  }
  if (!data.shaadiGuests) data.shaadiGuests = { brideSide: null, groomSide: null, estimatedGuests: null }
  if (!Array.isArray(data.rituals)) data.rituals = createRituals()
  if (!data.halwai) data.halwai = { from: '', to: '', days: [] }
  if (!Array.isArray(data.halwai.days)) data.halwai.days = []
  if (!data.halwai.menuSeeded) {
    if (data.halwai.days.length === 0) {
      data.halwai.days = createFoodMenu()
      if (!data.halwai.from) data.halwai.from = '2027-02-20'
      if (!data.halwai.to) data.halwai.to = '2027-02-25'
    }
    data.halwai.menuSeeded = true
  }
  for (const day of data.halwai.days) {
    if (!Array.isArray(day.meals)) {
      const lines = (day.menu || '')
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
      day.meals = lines.length ? [{ id: `meal-${day.id || 'day'}`, meal: 'Menu', items: lines }] : []
    }
    for (const meal of day.meals) {
      if (!meal.id) meal.id = `meal-${day.id}-${meal.meal}`
      if (!meal.meal) meal.meal = ''
      if (!Array.isArray(meal.items)) meal.items = []
    }
    day.menu = day.meals.map((meal) => `${meal.meal}: ${meal.items.join(', ')}`).join('\n')
  }
  const functions = new Set(data.functions.map((fn) => fn.id))
  for (const row of data.rituals) {
    if (!row.id) row.id = `rit-${Date.now()}`
    if (row.count == null) row.count = ''
    if (!row.vidh) row.vidh = ''
    if (!row.functionId || !functions.has(row.functionId)) row.functionId = 'shaadi'
    if (typeof row.purchased !== 'boolean') row.purchased = false
    if (row.notes == null) row.notes = ''
    if (!row.name) row.name = ''
    row.vidh = row.vidh.trim()
  }
  if (!Array.isArray(data.ritualGroups)) data.ritualGroups = []
  const seenGroups = new Set(data.ritualGroups.map((group) => `${group.functionId}\0${group.name}`))
  for (const row of data.rituals) {
    const key = `${row.functionId}\0${row.vidh}`
    if (seenGroups.has(key)) continue
    seenGroups.add(key)
    data.ritualGroups.push({ id: uid('vidh'), name: row.vidh, functionId: row.functionId })
  }
  for (const group of data.ritualGroups) {
    if (!group.id) group.id = uid('vidh')
    if (group.name == null) group.name = ''
    group.name = group.name.trim()
    if (!group.functionId || !functions.has(group.functionId)) group.functionId = 'shaadi'
  }
  data.kapda = syncKapda(data.people, data.kapda)
  syncEstimate(data.people, data.siddhant, 'siddhant')
  syncEstimate(data.people, data.shaadiGuests, 'shaadi')
  for (const room of data.rooms) {
    if (!Array.isArray(room.stays)) room.stays = []
    room.stays = room.stays.filter((stay) => !noRoom.has(stay.memberId))
    for (const stay of room.stays) {
      if (stay.memberId == null) stay.memberId = ''
    }
  }
  return data
}

function syncEstimate(people: PlannerData['people'], plan: GuestEstimate, functionId: 'siddhant' | 'shaadi') {
  const bride = brideSideCount(people, functionId)
  const groom = typeof plan.groomSide === 'number' ? plan.groomSide : 0
  plan.brideSide = bride
  plan.estimatedGuests = bride + groom
}

interface StoredPlan {
  saved: boolean
  plan: PlannerData | null
}

function readLocal(): PlannerData | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as PlannerData
    if (!parsed || !Array.isArray(parsed.people) || !Array.isArray(parsed.functions)) return null
    return normalize(parsed)
  } catch {
    return null
  }
}

function clearLocal() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // The shared plan does not depend on this browser's storage.
  }
}

function planBody(data: PlannerData): string {
  const copy = structuredClone(data)
  for (const group of copy.ritualGroups) group.id = ''
  return JSON.stringify(copy)
}

function isUneditedSeed(local: PlannerData): boolean {
  return planBody(local) === planBody(normalize(createSeed()))
}

async function fetchPlan(): Promise<StoredPlan> {
  const res = await fetch('/api/plan', { cache: 'no-store' })
  if (!res.ok) throw new Error('load')
  const body = (await res.json()) as { saved?: boolean; plan?: PlannerData }
  if (!body?.saved || !body.plan) return { saved: false, plan: null }
  return { saved: true, plan: body.plan }
}

export const invitationView = location.pathname.startsWith('/install/')
function viewOnly() { window.alert('This invitation is view only. No changes were saved.') }

async function saveAndLoad(plan: PlannerData): Promise<PlannerData> {
  if (invitationView) throw Error('View only')
  const put = await fetch('/api/plan', {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(plan),
    cache: 'no-store',
  })
  if (!put.ok) throw new Error('save')
  const loaded = await fetchPlan()
  if (!loaded.saved || !loaded.plan) throw new Error('missing')
  return loaded.plan
}

export function PlannerProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<PlannerData | null>(null)
  const [saveError, setSaveError] = useState(false)
  const [shared, setShared] = useState(false)
  const dataRef = useRef<PlannerData | null>(null)
  const editGen = useRef(0)
  const savedGen = useRef(0)
  const saveTail = useRef<Promise<void>>(Promise.resolve())
  const ready = useRef(false)

  useEffect(() => {
    let active = true
    const applyServer = (plan: PlannerData) => {
      dataRef.current = plan
      savedGen.current = editGen.current
      ready.current = true
      setShared(true)
      setSaveError(false)
      setData(plan)
    }
    void (async () => {
      try {
        const remote = await fetchPlan()
        if (!active) return
        if (remote.saved && remote.plan) {
          clearLocal()
          const clothesBefore = JSON.stringify(remote.plan.kapda ?? [])
          const plan = normalize(remote.plan)
          const clothesChanged = JSON.stringify(plan.kapda) !== clothesBefore
          dataRef.current = plan
          ready.current = true
          setShared(true)
          setSaveError(false)
          setData(plan)
          if (invitationView || !clothesChanged) {
            savedGen.current = editGen.current
            return
          }
          const my = ++editGen.current
          saveTail.current = saveTail.current.then(async () => {
            if (!active || my !== editGen.current) return
            try {
              const saved = normalize(await saveAndLoad(plan))
              if (!active || my !== editGen.current) return
              dataRef.current = saved
              savedGen.current = my
              setData(saved)
              setShared(true)
              setSaveError(false)
            } catch {
              if (active && my === editGen.current) setSaveError(true)
            }
          })
          return
        }
        const local = readLocal()
        if (!invitationView && local && !isUneditedSeed(local)) {
          const plan = normalize(await saveAndLoad(local))
          if (!active) return
          clearLocal()
          applyServer(plan)
          return
        }
        if (!active) return
        const seed = normalize(createSeed())
        dataRef.current = seed
        ready.current = true
        setShared(false)
        setSaveError(false)
        setData(seed)
      } catch {
        if (!active) return
        const local = readLocal()
        const fallback = local ?? normalize(createSeed())
        dataRef.current = fallback
        ready.current = true
        setShared(false)
        setSaveError(true)
        setData(fallback)
      }
    })()
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const pull = () => {
      if (!ready.current) return
      if (document.visibilityState === 'hidden') return
      if (editGen.current !== savedGen.current) return
      const seen = editGen.current
      void fetchPlan()
        .then((remote) => {
          if (editGen.current !== seen || !remote.saved || !remote.plan) return
          const plan = normalize(remote.plan)
          dataRef.current = plan
          setData(plan)
          setShared(true)
          setSaveError(false)
          clearLocal()
        })
        .catch(() => {
          if (editGen.current !== seen) return
          setSaveError(true)
        })
    }
    document.addEventListener('visibilitychange', pull)
    window.addEventListener('pageshow', pull)
    window.addEventListener('focus', pull)
    return () => {
      document.removeEventListener('visibilitychange', pull)
      window.removeEventListener('pageshow', pull)
      window.removeEventListener('focus', pull)
    }
  }, [])

  const commit = (next: PlannerData) => {
    if (invitationView) return viewOnly()
    const my = ++editGen.current
    const normalized = normalize(next)
    dataRef.current = normalized
    setData(normalized)
    saveTail.current = saveTail.current.then(async () => {
      if (my !== editGen.current) return
      try {
        const plan = normalize(await saveAndLoad(normalized))
        if (my !== editGen.current) return
        dataRef.current = plan
        savedGen.current = my
        setData(plan)
        setShared(true)
        setSaveError(false)
        clearLocal()
      } catch {
        if (my !== editGen.current) return
        setSaveError(true)
      }
    })
  }

  if (!data) {
    return (
      <div className="app">
        <main className="wrap">
          <p className="note">Opening the shared plan…</p>
        </main>
      </div>
    )
  }

  const api: PlannerApi = {
    data,
    saveError,
    shared,
    update: (recipe) => {
      if (invitationView) return viewOnly()
      if (!dataRef.current) return
      const draft = structuredClone(dataRef.current)
      recipe(draft)
      commit(draft)
    },
    replace: (next) => commit(structuredClone(next)),
    reset: () => commit(createSeed()),
  }

  return <PlannerContext.Provider value={api}>{children}</PlannerContext.Provider>
}

export function usePlanner(): PlannerApi {
  const ctx = useContext(PlannerContext)
  if (!ctx) throw new Error('usePlanner must be used inside PlannerProvider')
  return ctx
}
