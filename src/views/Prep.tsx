import { useState } from 'react'
import { eatingSummary, mealHeadcount, presentGuests, travelSpan } from '../derive'
import { formatDate, uid } from '../format'
import { usePlanner } from '../store'
import type { HalwaiDay, MenuMeal, TentItem } from '../types'
import { Field, NumberField, PageHeader, PurchaseList, Sheet, StatusSelect } from '../ui'
import { GeneralNav, SectionTabs } from './DayPlan'

export function HalwaiPage({ part }: { part: 'overview' | 'prep' }) {
  if (part === 'overview') return <FoodOverview />
  return <FoodEditor />
}

function FoodOverview() {
  const { data } = usePlanner()
  const [openDates, setOpenDates] = useState<Record<string, boolean>>({})
  const days = foodDays(data.halwai.days.map((day) => day.date), travelSpan(presentGuests(data)))
  return (
    <>
      <PageHeader hindi="खाना" english="Food" />
      <GeneralNav current="food" />
      <SectionTabs base="general/food" part="overview" />
      <section className="panel">
        <h2>Who is eating</h2>
        {days.length === 0 ? <p className="note">No days yet.</p> : null}
        {days.map((date, index) => {
          const open = openDates[date] ?? index === 0
          const menu = data.halwai.days.find((day) => day.date === date)
          return (
            <div className="fold-block" key={date}>
              <button type="button" className="fold-heading" aria-expanded={open} onClick={() => setOpenDates((current) => ({ ...current, [date]: !open }))}>
                <span>{formatDate(date)}</span>
                <span className="fold-side">
                  <span className="fold-chev" aria-hidden="true">
                    {open ? '▾' : '▸'}
                  </span>
                </span>
              </button>
              {open ? (
                <div className="fold-body">
                  <div className="sub">Planned: {eatingSummary(mealHeadcount(data, date, false))}</div>
                  <div className="sub">Actual: {eatingSummary(mealHeadcount(data, date, true))}</div>
                  {(menu?.meals ?? []).map((meal) => (
                    <p key={meal.id}>
                      <strong>{meal.meal || 'Meal'}</strong>
                      {meal.items.length ? ` — ${meal.items.join(', ')}` : ''}
                    </p>
                  ))}
                </div>
              ) : null}
            </div>
          )
        })}
      </section>
    </>
  )
}

function foodDays(menuDates: string[], travelDates: string[]): string[] {
  return [...new Set([...menuDates, ...travelDates].filter(Boolean))].sort()
}

function FoodEditor() {
  const { data, update } = usePlanner()
  const [editing, setEditing] = useState<HalwaiDay | null>(null)
  return (
    <>
      <PageHeader hindi="खाना" english="Food · Preparation" />
      <GeneralNav current="food" />
      <SectionTabs base="general/food" part="prep" />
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
          <button
            type="button"
            className="btn tiny"
            onClick={() => setEditing({ id: uid('menu'), date: '', menu: '', people: null, meals: [{ id: uid('meal'), meal: 'Breakfast', items: [] }] })}
          >
            Add a day
          </button>
        </div>
        {data.halwai.days.length === 0 ? <div className="empty">No menu days yet.</div> : null}
        {data.halwai.days.map((day) => {
          return (
            <article className="person-card" key={day.id}>
              <div>
                <h3>{day.date ? formatDate(day.date) : 'Date not set'}</h3>
                {(day.meals ?? []).map((meal) => (
                  <p key={meal.id}>
                    <strong>{meal.meal || 'Meal'}</strong>
                    {meal.items.length ? ` — ${meal.items.join(', ')}` : ' — no dishes yet'}
                  </p>
                ))}
              </div>
              <div className="row-actions">
                <button type="button" className="btn ghost tiny" onClick={() => setEditing(day)}>
                  Edit
                </button>
                <button
                  type="button"
                  className="btn ghost tiny"
                  onClick={() => {
                    if (window.confirm(`Remove the menu for ${day.date ? formatDate(day.date) : 'this day'}?`)) {
                      update((draft) => {
                        draft.halwai.days = draft.halwai.days.filter((row) => row.id !== day.id)
                      })
                    }
                  }}
                >
                  Remove
                </button>
              </div>
            </article>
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
  function patchMeal(id: string, patch: Partial<MenuMeal>) {
    setDraft({ ...draft, meals: draft.meals.map((meal) => (meal.id === id ? { ...meal, ...patch } : meal)) })
  }
  return (
    <Sheet title="Menu day" onClose={onClose}>
      <Field label="Date" type="date" value={draft.date} onChange={(date) => setDraft({ ...draft, date })} />
      {draft.meals.map((meal) => (
        <div className="stay" key={meal.id}>
          <Field label="Meal" value={meal.meal} onChange={(name) => patchMeal(meal.id, { meal: name })} />
          <Field
            label="Dishes"
            textarea
            value={meal.items.join('\n')}
            onChange={(text) => patchMeal(meal.id, { items: text.split('\n').map((line) => line.trim()).filter(Boolean) })}
            hint="One dish on each line."
          />
          <button type="button" className="btn ghost tiny" onClick={() => setDraft({ ...draft, meals: draft.meals.filter((row) => row.id !== meal.id) })}>
            Remove this meal
          </button>
        </div>
      ))}
      <button
        type="button"
        className="btn ghost tiny"
        onClick={() => setDraft({ ...draft, meals: [...draft.meals, { id: uid('meal'), meal: '', items: [] }] })}
      >
        Add a meal
      </button>
      <button
        type="button"
        className="btn"
        onClick={() => {
          const meals = draft.meals.filter((meal) => meal.meal.trim() || meal.items.length)
          const menu = meals.map((meal) => `${meal.meal}: ${meal.items.join(', ')}`).join('\n')
          onSave({ ...draft, meals, menu, people: null })
        }}
      >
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
