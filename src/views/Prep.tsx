import { useState } from 'react'
import { presentGuests, presentOn } from '../derive'
import { uid } from '../format'
import { usePlanner } from '../store'
import type { HalwaiDay, TentItem } from '../types'
import { Field, NumberField, PageHeader, PurchaseList, Sheet, StatusSelect } from '../ui'
import { DayPlan, GeneralNav } from './DayPlan'

export function HalwaiPage() {
  const { data, update } = usePlanner()
  const [editing, setEditing] = useState<HalwaiDay | null>(null)
  return (
    <>
      <PageHeader
        hindi="खाना"
        english="Food"
        lede="Who is eating comes from each guest’s arrival and departure. The menu below stays editable, and each day also shows how many named guests those dates cover."
      />
      <GeneralNav current="food" />
      <DayPlan mode="eat" />
      <section className="panel">
        <h2>Booking</h2>
        <div className="grid-2">
          <Field label="From" type="date" value={data.halwai.from} onChange={(from) => update((draft) => (draft.halwai.from = from))} />
          <Field label="To" type="date" value={data.halwai.to} onChange={(to) => update((draft) => (draft.halwai.to = to))} />
        </div>
      </section>
      <section className="panel">
        <div className="panel-bar">
          <h2>Menu by date</h2>
          <button type="button" className="btn tiny" onClick={() => setEditing({ id: uid('menu'), date: '', menu: '', people: null })}>
            Add a day
          </button>
        </div>
        {data.halwai.days.length === 0 ? <div className="empty">No menu days yet.</div> : null}
        {data.halwai.days.map((day) => {
          const eating = day.date ? presentGuests(data).filter((guest) => presentOn(guest, day.date)).length : 0
          return (
          <div className="row" key={day.id}>
            <div className="row-main">
              <h3>{day.date || 'Date not set'}</h3>
              <div className="sub">
                {day.people != null ? `${day.people} people on the menu` : 'People not set'}
                {day.date ? ` · ${eating} eating that day` : ''}
                {day.menu ? ` · ${day.menu}` : ''}
              </div>
            </div>
            <div className="row-actions">
              <button type="button" className="btn ghost tiny" onClick={() => setEditing(day)}>
                Edit
              </button>
              <button
                type="button"
                className="btn ghost tiny"
                onClick={() => update((draft) => (draft.halwai.days = draft.halwai.days.filter((row) => row.id !== day.id)))}
              >
                Remove
              </button>
            </div>
          </div>
          )
        })}
      </section>
      {editing ? (
        <MenuSheet
          day={editing}
          onClose={() => setEditing(null)}
          onSave={(day) => {
            update((draft) => {
              const index = draft.halwai.days.findIndex((row) => row.id === day.id)
              if (index >= 0) draft.halwai.days[index] = day
              else draft.halwai.days.push(day)
            })
            setEditing(null)
          }}
        />
      ) : null}
    </>
  )
}

function MenuSheet({ day, onClose, onSave }: { day: HalwaiDay; onClose: () => void; onSave: (day: HalwaiDay) => void }) {
  const [draft, setDraft] = useState(day)
  return (
    <Sheet title="Menu day" onClose={onClose}>
      <Field label="Date" type="date" value={draft.date} onChange={(date) => setDraft({ ...draft, date })} />
      <NumberField label="Number of people" value={draft.people} onChange={(people) => setDraft({ ...draft, people })} />
      <Field label="Menu" textarea value={draft.menu} onChange={(menu) => setDraft({ ...draft, menu })} />
      <button type="button" className="btn" onClick={() => onSave(draft)}>
        Save
      </button>
    </Sheet>
  )
}

export function SamanPage({ embedded = false }: { embedded?: boolean }) {
  const { data, update } = usePlanner()
  return (
    <>
      {embedded ? null : (
        <PageHeader
          hindi="सामान"
          english="Shaadi saman"
          lede="Nothing was listed yet. Add each thing you need for the wedding, and mark it purchased or not."
        />
      )}
      <section className="panel">
        {embedded ? <h2>Shaadi saman</h2> : null}
        {embedded ? <p className="note">Nothing was listed yet. Add each thing you need for the wedding, and mark it purchased or not.</p> : null}
        <PurchaseList noun="items" items={data.saman} onChange={(saman) => update((draft) => (draft.saman = saman))} />
      </section>
    </>
  )
}

export function TentPage({ embedded = false }: { embedded?: boolean }) {
  const { data, update } = usePlanner()
  const [editing, setEditing] = useState<TentItem | null>(null)
  const tent = data.tent
  return (
    <>
      {embedded ? null : (
        <PageHeader
          hindi="टेंट"
          english="Tent and linen"
          lede="Dates and counts were not in the notes or the guest sheet, so the boxes start empty. Chairs, bed sheets, pillows, and blankets are here, and you can add anything else you are counting."
        />
      )}
      <section className="panel">
        <h2>{embedded ? 'Tent and linen' : 'Booking'}</h2>
        {embedded ? (
          <p className="note">Dates and counts start empty. Chairs, bed sheets, pillows, and blankets are here, and you can add anything else you are counting.</p>
        ) : null}
        <div className="grid-2">
          <Field label="From" type="date" value={tent.from} onChange={(from) => update((draft) => (draft.tent.from = from))} />
          <Field label="To" type="date" value={tent.to} onChange={(to) => update((draft) => (draft.tent.to = to))} />
          <NumberField label="Chairs" value={tent.chairs} onChange={(chairs) => update((draft) => (draft.tent.chairs = chairs))} />
          <NumberField label="Bed sheets" value={tent.bedSheets} onChange={(bedSheets) => update((draft) => (draft.tent.bedSheets = bedSheets))} />
          <NumberField label="Pillows" value={tent.pillows} onChange={(pillows) => update((draft) => (draft.tent.pillows = pillows))} />
          <NumberField label="Blankets" value={tent.blankets} onChange={(blankets) => update((draft) => (draft.tent.blankets = blankets))} />
        </div>
      </section>
      <section className="panel">
        <div className="panel-bar">
          <h2>Other counted items</h2>
          <button type="button" className="btn tiny" onClick={() => setEditing({ id: uid('tent'), name: '', count: null })}>
            Add an item
          </button>
        </div>
        {tent.items.length === 0 ? <div className="empty">No other items yet.</div> : null}
        {tent.items.map((item) => (
          <div className="row" key={item.id}>
            <div className="row-main">
              <h3>{item.name || 'Untitled'}</h3>
              <div className="sub">{item.count == null ? 'Count not set' : item.count}</div>
            </div>
            <div className="row-actions">
              <button type="button" className="btn ghost tiny" onClick={() => setEditing(item)}>
                Edit
              </button>
              <button
                type="button"
                className="btn ghost tiny"
                onClick={() => update((draft) => (draft.tent.items = draft.tent.items.filter((row) => row.id !== item.id)))}
              >
                Remove
              </button>
            </div>
          </div>
        ))}
      </section>
      {editing ? (
        <TentSheet
          item={editing}
          onClose={() => setEditing(null)}
          onSave={(item) => {
            update((draft) => {
              const index = draft.tent.items.findIndex((row) => row.id === item.id)
              if (index >= 0) draft.tent.items[index] = item
              else draft.tent.items.push(item)
            })
            setEditing(null)
          }}
        />
      ) : null}
    </>
  )
}

function TentSheet({ item, onClose, onSave }: { item: TentItem; onClose: () => void; onSave: (item: TentItem) => void }) {
  const [draft, setDraft] = useState(item)
  return (
    <Sheet title="Counted item" onClose={onClose}>
      <Field label="Name" value={draft.name} onChange={(name) => setDraft({ ...draft, name })} />
      <NumberField label="Count" value={draft.count} onChange={(count) => setDraft({ ...draft, count })} />
      <button type="button" className="btn" onClick={() => draft.name.trim() && onSave({ ...draft, name: draft.name.trim() })}>
        Save
      </button>
    </Sheet>
  )
}

export function CardsPage({ embedded = false }: { embedded?: boolean }) {
  const { data, update } = usePlanner()
  return (
    <>
      {embedded ? null : (
        <PageHeader
          hindi="कार्ड"
          english="Card design"
          lede="The online card is done. The physical card design is not done yet. Change either status as the work moves."
        />
      )}
      <section className="panel">
        {embedded ? <h2>Card design</h2> : null}
        {embedded ? <p className="note">The online card is done. The physical card design is not done yet.</p> : null}
        <div className="grid-2">
          <label className="field">
            <span>Online card design</span>
            <StatusSelect value={data.onlineCard} onChange={(onlineCard) => update((draft) => (draft.onlineCard = onlineCard))} />
          </label>
          <label className="field">
            <span>Physical card design</span>
            <StatusSelect value={data.physicalCard} onChange={(physicalCard) => update((draft) => (draft.physicalCard = physicalCard))} />
          </label>
        </div>
      </section>
    </>
  )
}
