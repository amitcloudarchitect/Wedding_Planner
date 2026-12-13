import { crewLodging } from './spaces'
import { presentGuests, householdSize } from './derive'
import { STATUS_LABEL, assignmentLabel, partySize } from './format'
import { FUNCTION_NAV, functionSlug } from './routes'
import type { PlannerData, TrackedItem, TriStatus } from './types'

export interface TaskRow {
  id: string
  area: string
  name: string
  detail: string
  status: TriStatus
  href: string
}

export interface OpenNote {
  id: string
  text: string
  detail?: string
  href: string
}

function clothesTaskName(data: PlannerData, row: PlannerData['kapda'][number]): string {
  const who = assignmentLabel(data.people, row.personId, row.memberId, row.personName)
  const name = [who.family, who.person].filter(Boolean).join(' · ') || 'Unassigned'
  return `${row.garment || 'Garment'} · ${name}`
}

export function taskRows(data: PlannerData): TaskRow[] {
  const rows: TaskRow[] = []
  for (const row of data.activities ?? []) {
    rows.push({ ...row, area: 'Activities', detail: [row.owner ? `Owner: ${row.owner}` : 'Unassigned', row.notes].filter(Boolean).join(' · '), href: `#/general/activities?edit=${encodeURIComponent(row.id)}` })
  }
  for (const row of data.groomItems ?? []) {
    const stage = row.status === 'done' ? 'Given' : row.status === 'in-progress' ? 'Purchased · Not given' : 'To purchase'
    rows.push({ ...row, area: 'Gifts for the Groom', detail: [stage, row.owner ? `Owner: ${row.owner}` : 'Unassigned', row.notes].filter(Boolean).join(' · '), href: `#/general/groom?edit=${encodeURIComponent(row.id)}` })
  }
  const pushTracked = (area: string, items: TrackedItem[] | undefined, href: string) => {
    for (const item of items ?? []) {
      rows.push({
        id: item.id,
        area,
        name: item.name || 'Untitled',
        detail: [item.quantity, item.notes].filter(Boolean).join(' · '),
        status: item.status,
        href,
      })
    }
  }

  for (const entry of FUNCTION_NAV) {
    const fn = data.functions.find((item) => item.id === entry.id)
    if (!fn) continue
    rows.push({
      id: `venue-${fn.id}`,
      area: entry.label,
      name: 'Venue booking',
      detail: fn.venue || 'Venue not set',
      status: fn.venueBooking,
      href: `#/${entry.slug}/prep`,
    })
  }

  rows.push(
    { id: 'sticker-final', area: 'Siddhant', name: 'Sticker finalisation', detail: '', status: data.siddhant.stickerFinal, href: '#/siddhant/prep' },
    { id: 'sticker-print', area: 'Siddhant', name: 'Sticker print', detail: '', status: data.siddhant.stickerPrint, href: '#/siddhant/prep' },
    { id: 'siddhant-invite', area: 'Siddhant', name: 'Siddhant invitation', detail: '', status: data.siddhant.invitation, href: '#/siddhant/prep' },
  )
  pushTracked('Siddhant masala', data.siddhant.masala, '#/siddhant/prep')
  pushTracked('Siddhant snacks', data.siddhant.snacks, '#/siddhant/prep')
  pushTracked('Mehendi purchase', data.mehendiPurchase, '#/mehendi/prep')
  pushTracked('Mehendi decoration', data.mehendiDecor, '#/mehendi/prep')
  pushTracked('Haldi purchase', data.haldiPurchase, '#/haldi/prep')
  pushTracked('Haldi decoration', data.haldiDecor, '#/haldi/prep')
  pushTracked('Sangeet preparation', data.sangeetPrep, '#/sangeet/prep')
  pushTracked('Blue Day preparation', data.bluePrep, '#/blue/prep')
  pushTracked('Lava bhujai & Kumram preparation', data.lavaPrep, '#/lava/prep')

  for (const item of data.saman) {
    rows.push({
      id: item.id,
      area: 'Shubh Vivah saman',
      name: item.name || 'Untitled',
      detail: item.notes,
      status: item.purchased ? 'done' : 'not-done',
      href: '#/vivah/prep',
    })
  }

  rows.push(
    { id: 'online-card', area: 'Cards', name: 'Online card design', detail: '', status: data.onlineCard, href: '#/vivah/prep' },
    { id: 'physical-card', area: 'Cards', name: 'Physical card design', detail: '', status: data.physicalCard, href: '#/vivah/prep' },
  )

  for (const item of data.rituals ?? []) {
    const fn = FUNCTION_NAV.find((entry) => entry.id === item.functionId)
    rows.push({
      id: item.id,
      area: 'Ritual materials',
      name: item.name || 'Untitled',
      detail: [fn?.label, item.vidh, item.count ? `count ${item.count}` : '', item.notes].filter(Boolean).join(' · '),
      status: item.purchased ? 'done' : 'not-done',
      href: '#/general/rituals/prep',
    })
  }

  for (const row of data.kapda) {
    rows.push({
      id: row.id,
      area: 'Clothes',
      name: clothesTaskName(data, row),
      detail: [row.quantity == null ? '' : String(row.quantity), row.notes].filter(Boolean).join(' · '),
      status: row.status,
      href: '#/general/clothes',
    })
  }

  return rows
}

export function functionTasks(data: PlannerData, id: PlannerData['functions'][number]['id'], rows: TaskRow[]) {
  const path = '#/' + functionSlug(id) + '/prep'
  const rituals = new Set((data.rituals ?? []).filter(item => item.functionId === id).map(item => item.id))
  return rows.filter(row => row.href === path || (row.area === 'Ritual materials' && rituals.has(row.id)))
}

export function statusCounts(rows: TaskRow[]): { done: number; progress: number; open: number } {
  return {
    done: rows.filter((row) => row.status === 'done').length,
    progress: rows.filter((row) => row.status === 'in-progress').length,
    open: rows.filter((row) => row.status === 'not-done').length,
  }
}

export function openNotes(data: PlannerData): OpenNote[] {
  const notes: OpenNote[] = []
  for (const entry of FUNCTION_NAV) {
    const fn = data.functions.find((item) => item.id === entry.id)
    if (!fn) continue
    const href = `#/${functionSlug(fn.id)}`
    if (!fn.date) notes.push({ id: `date-${fn.id}`, text: `${entry.label} has no date`, href })
    if (!fn.venue.trim()) notes.push({ id: `venue-blank-${fn.id}`, text: `${entry.label} has no venue`, href })
    if (fn.venueBooking !== 'done') {
      notes.push({ id: `book-${fn.id}`, text: `${entry.label} venue booking is ${STATUS_LABEL[fn.venueBooking].toLowerCase()}`, href: href + "/prep" })
    }
  }

  const crew = crewLodging(data)
  if (crew.pending) notes.push({ id: 'crew', text: `Assign beds for ${crew.pending} helpers`, href: '#/general/rooms/prep' })
  const conflicts = presentGuests(data).filter((guest) => guest.accommodationRequired && guest.conflict)
  if (conflicts.length) notes.push({ id: 'move', text: `Move ${conflicts.length} guests from reserved rooms`, href: '#/general/rooms/prep' })
  const unknown = data.people.filter((row) => !row.members.length && row.name !== row.group && row.householdSize == null && !householdSize(row))
  if (unknown.length) notes.push({ id: 'unknown-counts', text: `Confirm ${unknown.length} missing household counts`, href: '#/general/guests/prep' })
  const unnamed = data.people.filter((person) => (partySize(person) ?? 0) > 0 && person.members.length === 0)
  if (unnamed.length) {
    notes.push({
      id: 'names',
      text: `${unnamed.length} guest groups still need each person's name`,
      href: '#/general/guests',
    })
  }

  if (!data.halwai.days.length) {
    notes.push({ id: 'menu', text: 'Food has no menu days yet', href: '#/general/food' })
  } else {
    const blank = data.halwai.days.filter((day) => !day.menu.trim())
    if (blank.length) notes.push({ id: 'menu-blank', text: `${blank.length} menu days have no dishes written`, href: '#/general/food' })
  }

  const clothesOpen = data.kapda.filter((row) => row.status !== 'done').length
  if (clothesOpen) {
    notes.push({ id: 'clothes', text: `${clothesOpen} clothes still to buy or finish`, href: '#/general/clothes' })
  }

  const rest: TaskRow[] = []
  for (const row of taskRows(data)) {
    if (row.status === 'done' || row.area === 'Clothes' || row.id.startsWith('venue-')) continue
    if (row.area === 'Activities' || row.area === 'Gifts for the Groom') {
      const stage = row.area === 'Activities' ? STATUS_LABEL[row.status] + ' · ' : ''
      notes.push({ id: row.id, text: row.name, detail: [row.area, stage + row.detail].join(' · '), href: row.href })
    } else {
      rest.push(row)
    }
  }
  const grouped = new Map<string, typeof rest>()
  for (const task of rest) {
    const list = grouped.get(task.area) ?? []
    list.push(task)
    grouped.set(task.area, list)
  }
  for (const [area, items] of grouped) {
    if (items.length > 2) {
      notes.push({ id: `area-${area}`, text: `${items.length} ${area} items are still open`, href: items[0]?.href ?? '#/reports/tasks' })
    } else {
      for (const task of items) {
        notes.push({ id: task.id, text: `${task.area}: ${task.name} is ${STATUS_LABEL[task.status].toLowerCase()}`, href: task.href })
      }
    }
  }

  return notes
}
