// Run with esbuild scripts/test-accommodation.ts --bundle --platform=node | node
import assert from 'node:assert/strict'
import { createSeed } from '../src/seed'
import { normalize } from '../src/store'
import { dailyPlan, withBuffer, planningDates, householdSize, mealPlan, assignRoom, assignedGuests, mealHeadcount } from '../src/derive'

const date = '2027-02-20'
const plan = createSeed()
const group = plan.people[0]
group.members = ['A', 'B'].map(id => ({
  id, name: id, kind: 'man', arrival: date, departure: '2027-02-22',
  arrived: true, attending: { haldi: true }, clothes: [], side: '',
}))
plan.people = [group]
plan.rooms = [{ id: 'room', code: '1', name: '', notes: '', stays:
  group.members.map(member => ({ personId: group.id, memberId: member.id, from: '', to: '' })) }]
const original = normalize(plan)
assert.equal(original.people[0].members[0].accommodationRequired, true)
assert.equal(assignedGuests(original, date).length, 2)
original.people[0].members[0].accommodationRequired = false
const saved = normalize(JSON.parse(JSON.stringify(original)))
assert.deepEqual(saved.rooms[0].stays.map(s => s.memberId), ['B'])
for (const actual of [false, true]) {
  assert.equal(assignedGuests(saved, date, actual).length, 1)
  assert.equal(mealHeadcount(saved, date, actual).men, 2)
}
assert.equal(saved.people[0].members[0].attending.haldi, true)
saved.people[0].members[0].accommodationRequired = true
assert.equal(normalize(saved).rooms[0].stays.length, 1)

saved.rooms.push({ id: 'second', code: '2', name: '', notes: '', stays: [] })
assignRoom(saved, 'A', 'room')
assert.equal(assignedGuests(saved, date).length, 2)
const stay = saved.rooms[0].stays.find(s => s.memberId === 'A')!
stay.from = date
assignRoom(saved, 'A', 'second')
assert.deepEqual(saved.rooms[0].stays.map(s => s.memberId), ['B'])
assert.deepEqual(saved.rooms[1].stays, [stay])
assignRoom(saved, 'A', 'missing')
assert.deepEqual(saved.rooms[1].stays, [stay])
saved.people[0].members[0].accommodationRequired = false
normalize(saved)
assignRoom(saved, 'A', 'second')
assert.equal(saved.rooms[1].stays.length, 0)

const household = { ...group, id: 'family', members: [], attendance: { mehendi: 4, haldi: 3 } }
assert.equal(householdSize(household), 4)
saved.people.push(household)
for (const fn of saved.functions) {
  if (fn.id === 'mehendi' || fn.id === 'haldi') fn.date = date
}
const firstDay = dailyPlan(saved, date)
assert.equal(firstDay.total, 6)
assert.equal(firstDay.beds, 1)
assert.equal(firstDay.assigned, 1)
assert.equal(mealPlan(firstDay, { meal: 'Lunch', headcountSource: 'travel' }), 2)
assert.equal(mealPlan(firstDay, { meal: 'Lunch', headcountSource: 'daily' }), 6)
saved.spaceUses = [{ id: 'test', roomId: 'room', space: 'room', purpose: 'Store', from: '2027-02-21', to: '' }]
assert.equal(dailyPlan(saved, date).assigned, 1)
assert.equal(dailyPlan(saved, '2027-02-21').assigned, 0)
assert.equal(dailyPlan(saved, '2027-02-22').beds, 0)
assert.equal(dailyPlan(saved, '2027-02-22').present, 2)
assignRoom(saved, 'B', 'second')
assignRoom(saved, 'B', 'room')
assert.equal(saved.rooms[1].stays.length, 1)

assert.equal(withBuffer(120), 132)
assert.equal(withBuffer(121), 134)
assert.equal(withBuffer(440), 484)
assert.equal(firstDay.batches, 4)
assert.equal(firstDay.linen, 2)
assert.equal(firstDay.seats, Math.ceil(firstDay.portions / 4))
assert.equal(mealPlan(firstDay, { meal: 'Breakfast' }), mealPlan(firstDay, { meal: 'Dinner' }))
assert.ok(planningDates(saved).every((day) => day <= '2027-02-24'))
saved.people[0].members[1].kind = 'boy'
assert.equal(dailyPlan(saved, date).beds, 1)

const baseline = dailyPlan(saved, date)
saved.crew = [{ id: 'photo', role: 'Photography', count: 3, arrival: date, departure: '2027-02-22',
  meals: true, overnight: true, roomId: 'second', workRoomId: '', workspace: '' }]
const staffed = dailyPlan(saved, date)
assert.equal(staffed.total, baseline.total)
assert.equal(staffed.diners, baseline.diners + 3)
assert.equal(staffed.beds, baseline.beds + 3)
assert.equal(staffed.assigned, baseline.assigned + 3)
assert.equal(dailyPlan(saved, '2027-02-22').crewBeds, 0)
assert.equal(dailyPlan(saved, '2027-02-22').crewMeals, 3)
assert.equal(dailyPlan(saved, '2027-02-23').crewMeals, 0)
Object.assign(saved.crew[0], { meals: false, overnight: false, roomId: '', workRoomId: 'second' })
assert.equal(dailyPlan(saved, date).assigned, 0)
assert.equal(dailyPlan(saved, date).diners, baseline.diners)
