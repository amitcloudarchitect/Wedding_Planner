import type { FunctionId } from './types'

export const FUNCTION_NAV: { id: FunctionId; slug: string; label: string }[] = [
  { id: 'shaadi', slug: 'vivah', label: 'Shubh Vivah' },
  { id: 'siddhant', slug: 'siddhant', label: 'Siddhant' },
  { id: 'mehendi', slug: 'mehendi', label: 'Mehendi' },
  { id: 'haldi', slug: 'haldi', label: 'Haldi' },
  { id: 'sangeet', slug: 'sangeet', label: 'Sangeet' },
  { id: 'blue', slug: 'blue', label: 'Blue Day' },
  { id: 'lava', slug: 'lava', label: 'Lava bhujai & Kumram' },
]

export const REPORT_NAV: { id: string; label: string }[] = [
  { id: 'guests', label: 'Guests by function' },
  { id: 'names', label: 'Named people' },
  { id: 'rooms', label: 'Accommodation' },
  { id: 'clothes', label: 'Clothes' },
  { id: 'food', label: 'Food and menus' },
  { id: 'tasks', label: 'Tasks and purchases' },
]

export function functionSlug(id: FunctionId): string {
  return FUNCTION_NAV.find((item) => item.id === id)?.slug ?? id
}

export function cleanPath(route: string): string {
  return route.replace(/^\/+|\/+$/g, '')
}

const ALIASES: Record<string, string> = {
  activities: 'general/activities',
  groom: 'general/groom',
  shaadi: 'vivah',
  'shaadi/prep': 'vivah/prep',
  people: 'general/guests',
  kapda: 'general/clothes',
  halwai: 'general/food',
  rooms: 'general/rooms',
  invites: 'vivah/prep',
  saman: 'vivah/prep',
  tent: 'vivah/prep',
  cards: 'vivah/prep',
}

export function canonicalPath(route: string): string {
  const path = cleanPath(route)
  return ALIASES[path] ?? path
}

export const PLANNING_NAV = [
  { id: 'food', label: 'Food' },
  { id: 'rooms', label: 'Accommodation' },
  { id: 'clothes', label: 'Clothes' },
  { id: 'rituals', label: 'Ritual materials' },
] as const
