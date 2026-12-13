import type { CrewTeam, GuestMember, PlannerData, SpaceUse } from './types'

export function spaceUses(data: PlannerData): SpaceUse[] {
  if (Array.isArray(data.spaceUses)) return data.spaceUses
  const defaults = [
    { id: 'kobra', roomId: 'room-82-1F-AR', space: 'Amit Room', purpose: 'Kobra ghar', from: '2027-02-22', to: '2027-02-26' },
    { id: 'store', roomId: 'room-83-GF-GR', space: '83 ground floor guest room', purpose: 'Store room', from: '2027-02-19', to: '2027-02-24' },
    { id: 'kitchen', roomId: '', space: 'Chacha basement', purpose: 'Cooking', from: '2027-02-19', to: '2027-02-24' },
    { id: 'dining', roomId: '', space: 'Tent', purpose: 'Dining · tables and chairs', from: '', to: '' },
  ]
  return defaults.filter((use) => !use.roomId || data.rooms.some((room) => room.id === use.roomId))
}

export function reservation(data: PlannerData, id: string, guest: Pick<GuestMember, 'arrival' | 'departure'>) {
  return roomUses(data).find((use) => use.roomId === id && id &&
    (!use.from || !guest.departure || guest.departure > use.from) &&
    (!use.to || !guest.arrival || guest.arrival <= use.to))
}

export function useOn(data: PlannerData, id: string, date: string) {
  return roomUses(data).find((use) => use.roomId === id && id &&
    (!use.from || use.from <= date) && (!use.to || use.to >= date))
}

export function roomUses(data: PlannerData) {
  const teams = data.crew?.filter((team) => team.workRoomId)
  if (!teams?.length) return spaceUses(data)
  return [...spaceUses(data), ...teams.map((team) => ({
    id: team.id, roomId: team.workRoomId, space: team.workspace,
    purpose: team.role + ' · workspace', from: team.arrival, to: team.departure,
  }))]
}

export function teamCount(teams: CrewTeam[]) {
  return teams.reduce((sum, team) => sum + team.count, 0)
}

export function crewLodging(data: PlannerData) {
  const teams = (data.crew ?? []).filter((team) => team.overnight)
  const total = teamCount(teams)
  const pending = teamCount(teams.filter((team) => !data.rooms.some((room) => room.id === team.roomId) ||
    reservation(data, team.roomId, team)))
  return { total, pending, assigned: total - pending }
}

export function roomCrew(data: PlannerData, id: string, date?: string) {
  return (data.crew ?? []).filter((team) => team.overnight && team.roomId === id &&
    (!date || (team.arrival <= date && date < team.departure && !useOn(data, id, date))))
}
