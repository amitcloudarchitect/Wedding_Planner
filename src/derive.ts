import type { KapdaItem, Person, PlannerData, WeddingFunction } from './types'
import { uid } from './format'

export function sumAttendance(people: Person[], key: string): number {
  return people.reduce((sum, person) => {
    const value = person.attendance[key]
    return sum + (typeof value === 'number' ? value : 0)
  }, 0)
}

export function plannedHeadcount(fn: WeddingFunction, people: Person[]): number {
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
  for (const [key, count] of Object.entries(person.attendance)) {
    if (typeof count === 'number' && count > 0) {
      const date = eventDate(data, key)
      if (date) dates.add(date)
    }
  }
  return [...dates].sort()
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
    for (const garment of GARMENTS) {
      const quantity = person[garment.key]
      const existing = next.find((row) => row.personId === person.id && row.garment === garment.label)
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
