import { SectionLoop } from '../SectionLoop'
import { Booking, Ceremonies } from './Ceremonies'
import { FUNCTION_NAV, functionSlug } from '../routes'
import { usePlanner } from '../store'
import type { FunctionId, WeddingFunction } from '../types'
import { Field, NumberField, PageHeader, StatusList } from '../ui'
import { GuestEstimate } from './Estimate'
import { InvitesPage } from './Invites'
import { CardsPage, SamanPage, TentPage } from './Prep'

const PREP: Record<Exclude<FunctionId, 'siddhant'>, string> = {
  mehendi: 'Purchase and decoration. Track items and their status.',
  haldi: 'Purchase and decoration. Track items and their status.',
  sangeet: 'Add what this evening still needs, then mark each task.',
  blue: 'Add what Blue Day still needs. Set the dress code below.',
  lava: 'Add what Lava bhujai & Kumram still needs, then mark each task.',
  shaadi: 'Invitations, the card, saman, and the tent. Each list can be added to, edited, and removed.',
}

export function PartNav({ slug, part }: { slug: string; part: 'overview' | 'prep' }) {
  return (
    <nav className="section-switch" aria-label={part === 'prep' ? 'Function checklists' : 'Functions'}>
      {part === 'overview' && <a href="#/functions">All functions</a>}
      {part === 'prep' && <a href="#/general">All preparation</a>}
      {FUNCTION_NAV.map(fn => (
        <a key={fn.id} className={slug === fn.slug ? 'on' : ''}
          href={`#/${fn.slug}${part === 'prep' ? '/prep' : ''}`}>{fn.label}</a>
      ))}
    </nav>
  )
}

export function FunctionPage({ id, part }: { id: Exclude<FunctionId, 'siddhant'>; part: 'overview' | 'prep' }) {
  const { data } = usePlanner()
  const fn = data.functions.find((item) => item.id === id)
  if (!fn) return null
  return (
    <>
      {part === 'prep' && <PageHeader hindi="तैयारी" english={fn.nameEnglish + ' · Preparation'} lede={PREP[id]} />}
      {part === 'overview' && <Ceremonies selected={fn} />}
      {part === 'prep' && <Booking fn={fn} />}
      <PartNav slug={functionSlug(id)} part={part} />
      {part === 'overview' && id === 'shaadi' && <>
        <GuestEstimate functionId="shaadi" readOnly />
        <details className="panel home-fold"><summary>The evening</summary>
          {data.schedule.map(item => <div className="gl-line" key={item.id}>
            <strong>{item.time}</strong> {item.label}
          </div>)}
          {!data.schedule.length && <p>Schedule to be confirmed.</p>}
        </details>
      </>}
      {part === 'prep' && (
        <SectionLoop key={id}>
          <FunctionEditor id={id} />
          {id === 'shaadi' ? <GuestEstimate functionId="shaadi" /> : null}
          {id === 'shaadi' ? <Evening /> : null}
          {id === 'blue' ? <DressCode /> : null}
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
        </SectionLoop>
      )}
    </>
  )
}

export function FunctionEditor({ id }: { id: FunctionId }) {
  const { data, update } = usePlanner()
  const fn = data.functions.find((item) => item.id === id)
  if (!fn) return null
  function patch(recipe: (fn: WeddingFunction) => void) {
    update((draft) => {
      const target = draft.functions.find((item) => item.id === id)
      if (target) recipe(target)
    })
  }

  return (
    <details key={id} className="panel home-fold">
      <summary>Edit function details</summary>
      <div className="grid-2">
        <Field label="Date" type="date" value={fn.date} onChange={(date) => patch((target) => (target.date = date))} />
        <Field label="Time" value={fn.time} onChange={(time) => patch((target) => (target.time = time))} />
      </div>
      <Field label="Venue" textarea value={fn.venue} onChange={(venue) => patch((target) => (target.venue = venue))} />
      <Field label="Note" textarea value={fn.note} onChange={(note) => patch((target) => (target.note = note))} />
      {id === 'siddhant' || id === 'shaadi' ? null : (
        <NumberField
          label="Manual headcount"
          value={fn.headcountOverride}
          hint="Leave blank to count named people marked as coming, plus people-only household counts for this function."
          onChange={(headcountOverride) => patch((target) => (target.headcountOverride = headcountOverride))}
        />
      )}
      {id === 'lava' ? (
        <p className="note">
          People-only households add their Lava bhujai & Kumram sheet count to this function. That count is not added to Chagradhur, Haldi, or Sangeet.
        </p>
      ) : null}
    </details>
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
      <details className="panel home-fold"><summary>Purchase <small>{data[purchaseKey].length} items</small></summary>
        <p className="note">Add each item and set its status.</p>
        <StatusList noun="purchase items" items={data[purchaseKey]} onChange={(items) => update((draft) => (draft[purchaseKey] = items))} />
      </details>
      <details className="panel home-fold"><summary>Decoration <small>{data[decorKey].length} items</small></summary>
        <StatusList noun="decoration items" showQuantity={false} items={data[decorKey]} onChange={(items) => update((draft) => (draft[decorKey] = items))} />
      </details>
    </>
  )
}

function PrepList({ field, title }: { field: 'sangeetPrep' | 'lavaPrep' | 'bluePrep'; title: string }) {
  const { data, update } = usePlanner()
  return (
    <details className="panel home-fold"><summary>{title} <small>{data[field].length} items</small></summary>
      <p className="note">Add each task and set its status.</p>
      <StatusList noun="tasks" items={data[field]} onChange={(items) => update((draft) => (draft[field] = items))} />
    </details>
  )
}

function DressCode() {
  const { data, update } = usePlanner()
  return (
    <details className="panel home-fold"><summary>Dress code</summary>
      <Field label="Dress code" value={data.dressCode} onChange={(dressCode) => update((draft) => (draft.dressCode = dressCode))} />
    </details>
  )
}

function Evening() {
  const { data, update } = usePlanner()
  return (
    <details className="panel home-fold"><summary>The evening <small>{data.schedule.length} moments</small></summary>
      <div className="panel-bar">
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
    </details>
  )
}
