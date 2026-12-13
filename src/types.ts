export type TriStatus = 'not-done' | 'in-progress' | 'done'

export type FunctionId = 'siddhant' | 'mehendi' | 'haldi' | 'sangeet' | 'blue' | 'lava' | 'shaadi'

export type GuestKind = 'man' | 'woman' | 'boy' | 'girl'

export type GuestSide = '' | 'bride' | 'other'

export interface GuestMember {
  id: string
  name: string
  kind: GuestKind
  side: GuestSide
  arrival: string
  departure: string
  attending: Record<string, boolean>
  accommodationRequired?: boolean
  arrived: boolean
  clothes: string[]
}

export interface Couple {
  lineHindi: string
  bride: string
  groom: string
  brideParents: string
  groomParents: string
  city: string
  tradition: string
  blessing: string
  hosts: string
  hostPlace: string
  phones: string
}

export interface WeddingFunction {
  id: FunctionId
  nameHindi: string
  nameEnglish: string
  date: string
  time: string
  venue: string
  venueBooking: TriStatus
  note: string
  headcountOverride: number | null
}

export interface ExtraEvent {
  id: string
  label: string
  date: string
  hint: string
}

export interface TrackedItem {
  id: string
  name: string
  quantity: string
  notes: string
  status: TriStatus
}

export interface PurchaseItem {
  id: string
  name: string
  notes: string
  purchased: boolean
}

export interface GuestEstimate {
  brideSide: number | null
  groomSide: number | null
  estimatedGuests: number | null
}

export interface SiddhantPlan {
  brideSide: number | null
  groomSide: number | null
  estimatedGuests: number | null
  masala: TrackedItem[]
  snacks: TrackedItem[]
  stickerFinal: TriStatus
  stickerPrint: TriStatus
  invitation: TriStatus
}

export interface Person {
  householdSize?: number | null
  id: string
  name: string
  group: string
  side: GuestSide
  mobile: string
  intimationByCall: boolean
  adultMale: number | null
  adultFemale: number | null
  boys: number | null
  girls: number | null
  attendance: Record<string, number | null>
  saree: number | null
  dhotiKurta: number | null
  kurtaPyjama: number | null
  bidai: number | null
  invited: boolean
  physicalInvite: 'done' | 'not-done'
  onlineInvite: 'done' | 'not-done'
  notes: string
  members: GuestMember[]
}

export interface KapdaItem {
  id: string
  personId: string | null
  memberId: string
  personName: string
  garment: string
  quantity: number | null
  status: TriStatus
  given: boolean
  notes: string
}

export interface MenuMeal {
  headcountSource?: string
  id: string
  meal: string
  items: string[]
}

export interface HalwaiDay {
  id: string
  date: string
  menu: string
  people: number | null
  meals: MenuMeal[]
}

export interface Halwai {
  from: string
  to: string
  days: HalwaiDay[]
  menuSeeded?: boolean
}

export interface RoomStay {
  personId: string
  memberId: string
  from: string
  to: string
}

export interface Room {
  id: string
  code: string
  name: string
  notes: string
  stays: RoomStay[]
}

export interface TentItem {
  id: string
  name: string
  count: number | null
}

export interface Tent {
  tables?: number | null
  diningBatches?: number | null
  seatsPerTable?: number | null
  from: string
  to: string
  chairs: number | null
  bedSheets: number | null
  pillows: number | null
  blankets: number | null
  items: TentItem[]
}

export interface ScheduleItem {
  id: string
  label: string
  time: string
}

export interface RitualItem {
  id: string
  name: string
  count: string
  vidh: string
  functionId: FunctionId
  purchased: boolean
  notes: string
}

export interface RitualGroup {
  id: string
  name: string
  functionId: FunctionId
}

export interface PlanEntry {
  date?: string
  id: string
  name: string
  owner: string
  notes: string
  status: TriStatus
}

export interface SpaceUse {
  id: string
  roomId: string
  space: string
  purpose: string
  from: string
  to: string
}

export interface CrewTeam {
  id: string
  role: string
  count: number
  arrival: string
  departure: string
  meals: boolean
  overnight: boolean
  roomId: string
  workRoomId: string
  workspace: string
}

export interface PlannerData {
  crew?: CrewTeam[]
  spaceUses?: SpaceUse[]
  venuePins?: Record<string, string>
  activities?: PlanEntry[]
  groomItems?: PlanEntry[]
  couple: Couple
  functions: WeddingFunction[]
  extraEvents: ExtraEvent[]
  siddhant: SiddhantPlan
  shaadiGuests: GuestEstimate
  people: Person[]
  kapda: KapdaItem[]
  halwai: Halwai
  rooms: Room[]
  saman: PurchaseItem[]
  haldiPurchase: TrackedItem[]
  haldiDecor: TrackedItem[]
  mehendiPurchase: TrackedItem[]
  mehendiDecor: TrackedItem[]
  sangeetPrep: TrackedItem[]
  lavaPrep: TrackedItem[]
  bluePrep: TrackedItem[]
  tent: Tent
  schedule: ScheduleItem[]
  dressCode: string
  onlineCard: TriStatus
  physicalCard: TriStatus
  rituals: RitualItem[]
  ritualGroups: RitualGroup[]
}
