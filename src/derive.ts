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

/** Counts on households that have no named people. Named guests are counted from their own attendance. */
export function householdCount(people: Person[], key: string): number {
  return people.reduce((sum, person) => {
    if (person.members.some((member) => member.name.trim())) return sum
    const value = person.attendance?.[key]
    return sum + (typeof value === 'number' ? value : 0)
  }, 0)
}

export function guestTotal(people: Person[], key: string): number {
  return sumAttendance(people, key) + householdCount(people, key)
}

export function comingCount(person: Person, key: string): number {
  return person.members.filter((member) => member.attending?.[key]).length
}

export function groupCounts(members: GuestMember[]): { adultMale: number; adultFemale: number; boys: number; girls: number } {
  const named = (members ?? []).filter((member) => member.name.trim())
  return {
    adultMale: named.filter((member) => member.kind === 'man').length,
    adultFemale: named.filter((member) => member.kind === 'woman').length,
    boys: named.filter((member) => member.kind === 'boy').length,
    girls: named.filter((member) => member.kind === 'girl').length,
  }
}

export function brideSideCount(people: Person[], functionId: string): number {
  const named = people.reduce(
    (sum, person) => sum + person.members.filter((member) => member.name.trim() && member.attending?.[functionId]).length,
    0,
  )
  return named + householdCount(people, functionId)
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
  return guestTotal(people, fn.id)
}

export function attendFromStay(
  member: { arrival?: string; departure?: string; attending?: Record<string, boolean> },
  dates: Record<string, string>,
): Record<string, boolean> | null {
  const arrival = (member.arrival || '').trim()
  const departure = (member.departure || '').trim()
  if (!arrival || !departure) return null
  const attending = { ...(member.attending ?? {}) }
  for (const [id, date] of Object.entries(dates)) {
    if (!date) continue
    attending[id] = arrival <= date && date <= departure
  }
  return attending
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
  arrived: boolean
  arrival: string
  departure: string
  accommodationRequired: boolean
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
        arrived: member.arrived === true,
        arrival: member.arrival || '',
        departure: member.departure || '',
        accommodationRequired: member.accommodationRequired !== false,
        room: member.accommodationRequired === false ? '' : rooms.get(member.id) ?? '',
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

export function mealHeadcount(data: PlannerData, date: string, arrivedOnly = true): MealHeadcount {
  const counts: MealHeadcount = { men: 0, women: 0, kids: 0 }
  if (!date) return counts
  for (const guest of presentGuests(data)) {
    if (!presentOn(guest, date)) continue
    if (arrivedOnly && !guest.arrived) continue
    if (guest.kind === 'man') counts.men += 1
    else if (guest.kind === 'woman') counts.women += 1
    else counts.kids += 1
  }
  return counts
}

export function assignedGuests(data: PlannerData, date: string, arrivedOnly = false): PresentGuest[] {
  if (!date) return []
  return presentGuests(data).filter((guest) => guest.room && presentOn(guest, date) && (!arrivedOnly || guest.arrived))
}

export function presentOn(guest: PresentGuest, date: string): boolean {
  if (!guest.arrival && !guest.departure) return false
  if (guest.arrival && date < guest.arrival) return false
  if (guest.departure && date > guest.departure) return false
  return true
}

export function eatingSummary(count: MealHeadcount): string {
  return `${count.men} men, ${count.women} women, ${count.kids} kids`
}

export function bedSummary(guests: PresentGuest[]): string {
  if (guests.length === 0) return '0 occupied beds'
  const beds = guests.length === 1 ? '1 occupied bed' : `${guests.length} occupied beds`
  return `${beds} · ${guests.map((guest) => `${guest.name} · ${guest.room}`).join(', ')}`
}

export function syncKapda(people: Person[], kapda: KapdaItem[]): KapdaItem[] {
  const next: KapdaItem[] = []
  for (const person of people) {
    for (const member of person.members) {
      if (!member.name.trim()) continue
      const wanted = [...new Set((member.clothes ?? []).map((item) => item.trim()).filter(Boolean))]
      for (const garment of wanted) {
        const existing = kapda.find((row) => row.memberId === member.id && row.garment === garment)
        if (existing) {
          next.push({
            ...existing,
            personId: person.id,
            memberId: member.id,
            personName: member.name,
            garment,
            given: existing.given === true,
          })
        } else {
          next.push({
            id: uid('kapda'),
            personId: person.id,
            memberId: member.id,
            personName: member.name,
            garment,
            quantity: 1,
            status: 'not-done',
            given: false,
            notes: '',
          })
        }
      }
    }
  }
  return next
}

// Change the assignment in one plan update, keeping any existing stay dates.
export function assignRoom(plan: PlannerData, memberId: string, roomId: string) {
  const target = plan.rooms.find((room) => room.id === roomId)
  const person = plan.people.find((row) => row.members.some((member) => member.id === memberId))
  const member = person?.members.find((row) => row.id === memberId)
  if (!target || !person || !member?.name.trim() || member.accommodationRequired === false) return
  const previous = plan.rooms.flatMap((room) => room.stays).find((stay) => stay.memberId === memberId)
  for (const room of plan.rooms) room.stays = room.stays.filter((stay) => stay.memberId !== memberId)
  target.stays.push({ from: '', to: '', ...previous, memberId, personId: person.id })
}
