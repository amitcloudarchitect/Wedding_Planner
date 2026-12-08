import type { GuestKind, GuestMember, Person, RoomStay, TriStatus } from './types'

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function formatDate(iso: string, short = false): string {
  if (!iso) return ''
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return iso
  const day = String(d).padStart(2, '0')
  return short ? `${day} ${MON[m - 1]}` : `${day} ${MONTHS[m - 1]} ${y}`
}

export function shortVenue(venue: string): string {
  const first = venue.split(',')[0]?.trim()
  return first || ''
}

export function partySize(person: Person): number | null {
  const parts = [person.adultMale, person.adultFemale, person.boys, person.girls]
  if (parts.every((n) => n == null)) return null
  return parts.reduce<number>((sum, n) => sum + (n ?? 0), 0)
}

export function partyLine(person: Person): string {
  const bits: string[] = []
  if (person.adultMale) bits.push(`${person.adultMale} men`)
  if (person.adultFemale) bits.push(`${person.adultFemale} women`)
  if (person.boys) bits.push(`${person.boys} boys`)
  if (person.girls) bits.push(`${person.girls} girls`)
  return bits.join(' · ')
}

export const STATUS_LABEL: Record<TriStatus, string> = {
  'not-done': 'Not done',
  'in-progress': 'In progress',
  done: 'Done',
}

export function cycleStatus(status: TriStatus): TriStatus {
  if (status === 'not-done') return 'in-progress'
  if (status === 'in-progress') return 'done'
  return 'not-done'
}

export function uid(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8)
  return `${prefix}-${rand}`
}

export const REMOVED_COLUMNS = new Set(['preSiddhant', 'postSiddhant', 'sheetCombined', 'postVivah'])

export const ATTENDANCE_FIELDS: { id: string; label: string; short: string }[] = [
  { id: 'siddhant', label: 'Siddhant', short: 'Siddhant' },
  { id: 'chagradhur', label: 'Chagradhur', short: 'Chagradhur' },
  { id: 'mehendi', label: 'Mehendi', short: 'Mehendi' },
  { id: 'haldi', label: 'Haldi', short: 'Haldi' },
  { id: 'sangeet', label: 'Sangeet', short: 'Sangeet' },
  { id: 'blue', label: 'Blue Day', short: 'Blue' },
  { id: 'lava', label: 'Lava bhujai & Kumram', short: 'Lava bhujai & Kumram' },
  { id: 'shaadi', label: 'Shubh Vivah', short: 'Vivah' },
]

export const KIND_LABEL: Record<GuestKind, string> = {
  man: 'Man',
  woman: 'Woman',
  boy: 'Boy',
  girl: 'Girl',
}

export function stayKey(stay: Pick<RoomStay, 'personId' | 'memberId'>): string {
  return stay.memberId ? stay.memberId : `house-${stay.personId}`
}

export const GARMENT_TYPES = ['Saree', 'Kurta Pyjama', 'Dhoti', 'Pant', 'Shirt']

export function garmentChoices(used: string[], current = ''): string[] {
  const choices = [...GARMENT_TYPES]
  for (const name of [...used, current]) {
    const trimmed = name.trim()
    if (trimmed && !choices.includes(trimmed)) choices.push(trimmed)
  }
  return choices
}

export function guestGroups(people: Person[]): string[] {
  const named: string[] = []
  const rest: string[] = []
  const namedSeen = new Set<string>()
  const seen = new Set<string>()
  for (const person of people) {
    const group = person.group.trim()
    if (!group) continue
    if (person.members.some((member) => member.name.trim()) && !namedSeen.has(group)) {
      namedSeen.add(group)
      named.push(group)
    }
    if (!seen.has(group)) {
      seen.add(group)
      rest.push(group)
    }
  }
  return [...named, ...rest.filter((group) => !namedSeen.has(group))]
}

export function peopleInGroup(people: Person[], group: string): { personId: string; member: GuestMember }[] {
  const rows: { personId: string; member: GuestMember }[] = []
  for (const person of people) {
    if (person.group.trim() !== group) continue
    for (const member of person.members) {
      if (!member.name.trim()) continue
      rows.push({ personId: person.id, member })
    }
  }
  return rows.sort((a, b) => a.member.name.localeCompare(b.member.name))
}

export function assignmentLabel(people: Person[], personId: string | null, memberId: string, fallbackName = ''): { family: string; person: string } {
  const family = people.find((row) => row.id === personId)
  const member = family?.members.find((row) => row.id === memberId)
  const person = member?.name || (memberId ? fallbackName : '')
  return { family: family?.name ?? '', person }
}

export function blankAttendance(): Record<string, number | null> {
  return Object.fromEntries(ATTENDANCE_FIELDS.map((field) => [field.id, null]))
}

export function telLinks(phones: string): string[] {
  return phones
    .split(/[,/]/)
    .map((part) => part.trim())
    .filter(Boolean)
}
