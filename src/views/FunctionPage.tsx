import { plannedHeadcount, sheetAttendance, sumAttendance } from '../derive'
import { functionSlug } from '../routes'
import { usePlanner } from '../store'
import type { FunctionId, WeddingFunction } from '../types'
import { Field, NumberField, PageHeader, StatusList, StatusSelect } from '../ui'
import { GuestEstimate } from './Estimate'
import { InvitesPage } from './Invites'
import { CardsPage, SamanPage, TentPage } from './Prep'

const COPY: Record<FunctionId, { lede: string }> = {
  siddhant: { lede: '' },
  mehendi: {
    lede: 'Mehendi is 20 February, from 3:00 PM, at Mallik Niwas.',
  },
  haldi: {
    lede: 'Haldi is 20 February, from 10:00 AM, at Mallik Niwas. The guest sheet did not count haldi on its own.',
  },
  sangeet: {
    lede: 'Sangeet is 21 February, from 2:00 PM, at Mallik Niwas.',
  },
  blue: {
    lede: 'Blue Day is the morning of the shaadi day, 22 February 2027. The blue dress code belongs here. The card did not name a separate venue.',
  },
  lava: {
    lede: 'Lava bhujai and kumram-bhor are 21 February at Mallik Niwas. The card did not give a time.',
  },
  shaadi: {
    lede: 'The marriage is 22 February 2027 at The Golden Lotus.',
  },
}

const PREP: Record<Exclude<FunctionId, 'siddhant'>, string> = {
  mehendi: 'Purchase and decoration. Both lists start empty, and every row can be edited.',
  haldi: 'Purchase and decoration. Both lists start empty, and every row can be edited.',
  sangeet: 'Add what this evening still needs, then mark each task.',
  blue: 'Add what Blue Day still needs. The dress code stays on the overview.',
  lava: 'Add what lava bhujai still needs, then mark each task.',
  shaadi: 'Invitations, the card, saman, and the tent. Each list can be added to, edited, and removed.',
}

export function PartNav({ slug, part }: { slug: string; part: 'overview' | 'prep' }) {
  return (
    <nav className="section-switch" aria-label="Section">
      <a className={part === 'overview' ? 'on' : ''} href={`#/${slug}`}>
        Overview
      </a>
      <a className={part === 'prep' ? 'on' : ''} href={`#/${slug}/prep`}>
        Preparation
      </a>
    </nav>
  )
}

export function FunctionPage({ id, part }: { id: Exclude<FunctionId, 'siddhant'>; part: 'overview' | 'prep' }) {
  const { data } = usePlanner()
  const fn = data.functions.find((item) => item.id === id)
  if (!fn) return null
  return (
    <>
      <PageHeader
        hindi={part === 'overview' ? fn.nameHindi : 'तैयारी'}
        english={part === 'overview' ? fn.nameEnglish : `${fn.nameEnglish} · Preparation`}
        lede={part === 'overview' ? COPY[id].lede : PREP[id]}
      />
      <PartNav slug={functionSlug(id)} part={part} />
      {part === 'overview' ? (
        <>
          <FunctionEditor id={id} />
          {id === 'shaadi' ? <GuestEstimate functionId="shaadi" /> : null}
          {id === 'shaadi' ? <Evening /> : null}
          {id === 'blue' ? <DressCode /> : null}
        </>
      ) : (
        <>
          {id === 'mehendi' ? <EventLists purchaseKey="mehendiPurchase" decorKey="mehendiDecor" /> : null}
          {id === 'haldi' ? <EventLists purchaseKey="haldiPurchase" decorKey="haldiDecor" /> : null}
          {id === 'shaadi' ? (
            <>
              <CardsPage embedded />
              <InvitesPage embedded />
              <SamanPage embedded />
              <TentPage embedded />
            </>
          ) : null}
          {id === 'sangeet' ? <PrepList field="sangeetPrep" title="Tasks" /> : null}
          {id === 'lava' ? <PrepList field="lavaPrep" title="Tasks" /> : null}
          {id === 'blue' ? <PrepList field="bluePrep" title="Tasks" /> : null}
        </>
      )}
    </>
  )
}

export function FunctionEditor({ id }: { id: FunctionId }) {
  const { data, update } = usePlanner()
  const fn = data.functions.find((item) => item.id === id)
  if (!fn) return null
  const derived = sumAttendance(data.people, id)
  const sheet = sheetAttendance(data.people, 'sheetCombined')
  const chagradhur = sheetAttendance(data.people, 'chagradhur')

  function patch(recipe: (fn: WeddingFunction) => void) {
    update((draft) => {
      const target = draft.functions.find((item) => item.id === id)
      if (target) recipe(target)
    })
  }

  return (
    <section className="panel">
      <h2>When and where</h2>
      <div className="grid-2">
        <Field label="Date" type="date" value={fn.date} onChange={(date) => patch((target) => (target.date = date))} />
        <Field label="Time" value={fn.time} onChange={(time) => patch((target) => (target.time = time))} />
      </div>
      <Field label="Venue" textarea value={fn.venue} onChange={(venue) => patch((target) => (target.venue = venue))} />
      <label className="field">
        <span>Venue booking</span>
        <StatusSelect value={fn.venueBooking} onChange={(venueBooking) => patch((target) => (target.venueBooking = venueBooking))} />
      </label>
      <Field label="Note" textarea value={fn.note} onChange={(note) => patch((target) => (target.note = note))} />
      <div className="stats">
        <div className="stat">
          <b>{derived}</b>
          <span>Named people coming</span>
        </div>
        {id === 'siddhant' || id === 'shaadi' ? (
          <div className="stat">
            <b>{plannedHeadcount(fn, data.people, data)}</b>
            <span>Estimated guests</span>
          </div>
        ) : (
          <div className="stat">
            <b>{plannedHeadcount(fn, data.people, data)}</b>
            <span>{fn.headcountOverride == null ? 'Showing the list' : 'Manual total'}</span>
          </div>
        )}
      </div>
      {id === 'siddhant' || id === 'shaadi' ? null : (
        <NumberField
          label="Manual headcount"
          value={fn.headcountOverride}
          hint="Leave blank to count the named people marked as coming."
          onChange={(headcountOverride) => patch((target) => (target.headcountOverride = headcountOverride))}
        />
      )}
      {id === 'haldi' || id === 'sangeet' || id === 'lava' ? (
        <p className="note">
          Guest sheet combined column for haldi / sangeet / kumram: {sheet}. It is dated 21 February and is not split across these three functions.
        </p>
      ) : null}
      {id === 'mehendi' || id === 'haldi' ? <p className="note">Chagradhur on the guest sheet, also 20 February: {chagradhur}.</p> : null}
    </section>
  )
}

function EventLists({
  purchaseKey,
  decorKey,
}: {
  purchaseKey: 'mehendiPurchase' | 'haldiPurchase'
  decorKey: 'mehendiDecor' | 'haldiDecor'
}) {
  const { data, update } = usePlanner()
  return (
    <>
      <section className="panel">
        <h2>Purchase</h2>
        <p className="note">Nothing was listed yet. Add each item and set its status.</p>
        <StatusList noun="purchase items" items={data[purchaseKey]} onChange={(items) => update((draft) => (draft[purchaseKey] = items))} />
      </section>
      <section className="panel">
        <h2>Decoration</h2>
        <StatusList noun="decoration items" showQuantity={false} items={data[decorKey]} onChange={(items) => update((draft) => (draft[decorKey] = items))} />
      </section>
    </>
  )
}

function PrepList({ field, title }: { field: 'sangeetPrep' | 'lavaPrep' | 'bluePrep'; title: string }) {
  const { data, update } = usePlanner()
  return (
    <section className="panel">
      <h2>{title}</h2>
      <p className="note">Nothing was listed yet. Add each task and set its status.</p>
      <StatusList noun="tasks" items={data[field]} onChange={(items) => update((draft) => (draft[field] = items))} />
    </section>
  )
}

function DressCode() {
  const { data, update } = usePlanner()
  return (
    <section className="panel">
      <h2>Dress</h2>
      <Field label="Dress code" value={data.dressCode} onChange={(dressCode) => update((draft) => (draft.dressCode = dressCode))} />
    </section>
  )
}

function Evening() {
  const { data, update } = usePlanner()
  return (
    <section className="panel">
      <div className="panel-bar">
        <h2>The evening</h2>
        <button
          type="button"
          className="btn tiny"
          onClick={() =>
            update((draft) => {
              draft.schedule.push({ id: `sch-${Date.now()}`, label: '', time: '' })
            })
          }
        >
          Add a time
        </button>
      </div>
      {data.schedule.map((item) => (
        <div className="row" key={item.id}>
          <div className="grid-2 span-2">
            <Field
              label="Moment"
              value={item.label}
              onChange={(label) =>
                update((draft) => {
                  const row = draft.schedule.find((entry) => entry.id === item.id)
                  if (row) row.label = label
                })
              }
            />
            <Field
              label="Time"
              value={item.time}
              onChange={(time) =>
                update((draft) => {
                  const row = draft.schedule.find((entry) => entry.id === item.id)
                  if (row) row.time = time
                })
              }
            />
          </div>
          <div className="row-actions">
            <button
              type="button"
              className="btn ghost tiny"
              onClick={() => update((draft) => (draft.schedule = draft.schedule.filter((entry) => entry.id !== item.id)))}
            >
              Remove
            </button>
          </div>
        </div>
      ))}
    </section>
  )
}
