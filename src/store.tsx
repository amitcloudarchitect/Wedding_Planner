import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { createFoodMenu } from './data/food-menu'
import { createRituals } from './data/rituals'
import { brideSideCount, groupCounts } from './derive'
import { blankAttendance, uid } from './format'
import { blueFunction, createSeed } from './seed'
import type { GuestEstimate, PlannerData } from './types'

const KEY = 'aditi-shivesh-vivah-v1'

interface PlannerApi {
  data: PlannerData
  saveError: boolean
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
  if (!Array.isArray(data.kapda)) data.kapda = []
  for (const row of data.kapda) {
    if (row.memberId == null) row.memberId = ''
    const family = data.people.find((person) => person.id === row.personId)
    if (!row.memberId && family && row.personName === family.name) row.personName = ''
  }
  for (const person of data.people) {
    if (!Array.isArray(person.members)) person.members = []
    for (const member of person.members) {
      if (!member.attending || typeof member.attending !== 'object') member.attending = {}
      if (!Array.isArray(member.clothes)) member.clothes = []
      if (member.arrival == null) member.arrival = ''
      if (member.departure == null) member.departure = ''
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
  syncEstimate(data.people, data.siddhant, 'siddhant')
  syncEstimate(data.people, data.shaadiGuests, 'shaadi')
  for (const room of data.rooms) {
    if (!Array.isArray(room.stays)) room.stays = []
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

function load(): PlannerData {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return normalize(createSeed())
    const parsed = JSON.parse(raw) as PlannerData
    if (!parsed || !Array.isArray(parsed.people) || !Array.isArray(parsed.functions)) return createSeed()
    return normalize(parsed)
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
        return normalize(draft)
      })
    },
    replace: (next) => setData(normalize(structuredClone(next))),
    reset: () => setData(normalize(createSeed())),
  }

  return <PlannerContext.Provider value={api}>{children}</PlannerContext.Provider>
}

export function usePlanner(): PlannerApi {
  const ctx = useContext(PlannerContext)
  if (!ctx) throw new Error('usePlanner must be used inside PlannerProvider')
  return ctx
}
