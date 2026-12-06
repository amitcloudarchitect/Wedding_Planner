import type { GuestKind, GuestMember, KapdaItem, Person, PlannerData, WeddingFunction } from './types'
import { uid } from './format'

export function sheetAttendance(people: Person[], key: string): number {
  return people.reduce((sum, person) => {
    const value = person.attendance[key]
    return sum + (typeof value === 'number' ? value : 0)
  }, 0)
}

export function sumAttendance(people: Person[], key: string): number {
  return people.reduce((sum, person) => sum + person.members.filter((member) => member.attending?.[key]).length, 0)
}

export function comingCount(person: Person, key: string): number {
  return person.members.filter((member) => member.attending?.[key]).length
}

export function isBrideSide(household: Person, member?: GuestMember): boolean {
  if (member?.side === 'bride') return true
  if (member?.side === 'other') return false
  return household.side === 'bride'
}

export function brideSideCount(people: Person[], functionId: string): number {
  let total = 0
  for (const household of people) {
    const named = (household.members ?? []).filter((member) => member.name.trim())
    const coming = named.filter((member) => member.attending?.[functionId])
    if (coming.length) {
      total += coming.filter((member) => isBrideSide(household, member)).length
      continue
    }
    if (household.side !== 'bride') continue
    const sheet = household.attendance?.[functionId]
    if (typeof sheet === 'number') total += sheet
  }
  return total
}

export function groomSideCount(data: PlannerData, functionId: 'siddhant' | 'shaadi'): number | null {
  const plan = functionId === 'siddhant' ? data.siddhant : data.shaadiGuests
  return typeof plan?.groomSide === 'number' ? plan.groomSide : null
}

export function functionEstimate(data: PlannerData, functionId: 'siddhant' | 'shaadi'): number {
  const bride = brideSideCount(data.people, functionId)
  return bride + (groomSideCount(data, functionId) ?? 0)
}

export function plannedHeadcount(fn: WeddingFunction, people: Person[], data?: PlannerData): number {
  if (data && (fn.id === 'siddhant' || fn.id === 'shaadi')) return functionEstimate(data, fn.id)
  if (typeof fn.headcountOverride === 'number') return fn.headcountOverride
  return sumAttendance(people, fn.id)
}

export function eventDate(data: PlannerData, key: string): string {
  const fn = data.functions.find((item) => item.id === key)
  if (fn) return fn.date
  return data.extraEvents.find((item) => item.id === key)?.date ?? ''
}

export function stayDates(person: Person, data: PlannerData): string[] {
  const dates = new Set<string>()
  for (const member of person.members) {
    for (const date of eachDate(member.arrival, member.departure)) dates.add(date)
  }
  if (dates.size) return [...dates].sort()
  for (const [key, count] of Object.entries(person.attendance)) {
    if (typeof count === 'number' && count > 0) {
      const date = eventDate(data, key)
      if (date) dates.add(date)
    }
  }
  return [...dates].sort()
}

export interface PresentGuest {
  memberId: string
  personId: string
  name: string
  family: string
  kind: GuestKind
  coming: boolean
  arrival: string
  departure: string
  room: string
}

export interface MealHeadcount {
  men: number
  women: number
  kids: number
}

export function presentGuests(data: PlannerData): PresentGuest[] {
  const rooms = new Map<string, string>()
  for (const room of data.rooms) {
    for (const stay of room.stays) {
      if (stay.memberId) rooms.set(stay.memberId, room.code || room.name || 'Room')
    }
  }
  const rows: PresentGuest[] = []
  for (const person of data.people) {
    for (const member of person.members) {
      if (!member.name.trim()) continue
      rows.push({
        memberId: member.id,
        personId: person.id,
        name: member.name,
        family: person.name,
        kind: member.kind,
        coming: Object.values(member.attending ?? {}).some(Boolean),
        arrival: member.arrival || '',
        departure: member.departure || '',
        room: rooms.get(member.id) ?? '',
      })
    }
  }
  return rows
}

export function eachDate(from: string, to: string): string[] {
  if (!from && !to) return []
  const start = from || to
  const end = to || from
  if (end < start) return [start]
  const dates: string[] = []
  const cursor = new Date(`${start}T00:00:00Z`)
  const last = new Date(`${end}T00:00:00Z`)
  while (cursor <= last && dates.length < 40) {
    dates.push(cursor.toISOString().slice(0, 10))
    cursor.setUTCDate(cursor.getUTCDate() + 1)
  }
  return dates
}

export function travelSpan(guests: PresentGuest[]): string[] {
  const starts = guests.map((guest) => guest.arrival).filter(Boolean).sort()
  const ends = guests.map((guest) => guest.departure).filter(Boolean).sort()
  if (!starts.length && !ends.length) return []
  return eachDate(starts[0] || ends[0] || '', ends[ends.length - 1] || starts[starts.length - 1] || '')
}

export function mealHeadcount(data: PlannerData, date: string): MealHeadcount {
  const counts: MealHeadcount = { men: 0, women: 0, kids: 0 }
  if (!date) return counts
  for (const guest of presentGuests(data)) {
    if (!guest.coming || !presentOn(guest, date)) continue
    if (guest.kind === 'man') counts.men += 1
    else if (guest.kind === 'woman') counts.women += 1
    else counts.kids += 1
  }
  return counts
}

export function presentOn(guest: PresentGuest, date: string): boolean {
  if (!guest.arrival && !guest.departure) return false
  if (guest.arrival && date < guest.arrival) return false
  if (guest.departure && date > guest.departure) return false
  return true
}

const GARMENTS: { key: 'saree' | 'dhotiKurta' | 'kurtaPyjama'; label: string }[] = [
  { key: 'saree', label: 'Saree' },
  { key: 'dhotiKurta', label: 'Dhoti Kurta' },
  { key: 'kurtaPyjama', label: 'Kurta Pyjama' },
]

export function syncKapda(people: Person[], kapda: KapdaItem[]): KapdaItem[] {
  const next = kapda.map((row) => ({ ...row, memberId: row.memberId ?? '' }))
  for (const row of next) {
    const person = people.find((item) => item.id === row.personId)
    if (!person) continue
    if (row.memberId) {
      const member = person.members.find((item) => item.id === row.memberId)
      row.personName = member?.name ?? ''
      if (!member) row.memberId = ''
    } else if (row.personName === person.name) {
      row.personName = ''
    }
  }

  const drop = new Set<string>()
  for (const person of people) {
    for (const member of person.members) {
      const wanted = new Set((member.clothes ?? []).map((item) => item.trim()).filter(Boolean))
      for (const garment of wanted) {
        const existing = next.find((row) => row.memberId === member.id && row.garment === garment)
        if (existing) {
          existing.personId = person.id
          existing.personName = member.name
        } else {
          next.push({
            id: uid('kapda'),
            personId: person.id,
            memberId: member.id,
            personName: member.name,
            garment,
            quantity: 1,
            status: 'not-done',
            notes: '',
          })
        }
      }
      for (const row of next) {
        if (row.memberId !== member.id || wanted.has(row.garment)) continue
        if (row.status === 'not-done' && row.notes.trim() === '') drop.add(row.id)
      }
    }
  }
  for (const person of people) {
    for (const garment of GARMENTS) {
      const quantity = person[garment.key]
      const existing = next.find((row) => row.personId === person.id && !row.memberId && row.garment === garment.label)
      const untouched = existing ? existing.status === 'not-done' && existing.notes.trim() === '' : false
      if (existing && untouched) {
        if (typeof quantity === 'number' && quantity > 0) existing.quantity = quantity
        else drop.add(existing.id)
      } else if (!existing && typeof quantity === 'number' && quantity > 0) {
        next.push({
          id: uid('kapda'),
          personId: person.id,
          memberId: '',
          personName: '',
          garment: garment.label,
          quantity,
          status: 'not-done',
          notes: '',
        })
      }
    }
  }
  return next.filter((row) => !drop.has(row.id))
}
