import { useState } from 'react'
import { Daily, SupplyNeeds } from './Daily'
import { dailyPlan, mealLabel, planningEnd, withBuffer, eatingSummary, mealHeadcount, planningDates } from '../derive'
import { formatDate, uid } from '../format'
import { usePlanner } from '../store'
import type { HalwaiDay, MenuMeal, TentItem } from '../types'
import { Field, NumberField, PageHeader, PurchaseList, Sheet, StatusSelect } from '../ui'
import { GeneralNav, PlanningNav, SectionTabs } from './DayPlan'

export function HalwaiPage({ part }: { part: 'overview' | 'prep' }) {
  if (part === 'overview') return <FoodOverview />
  return <FoodEditor />
}

function FoodOverview() {
  const { data } = usePlanner()
  const [openDates, setOpenDates] = useState<Record<string, boolean>>({})
  const days = planningDates(data)
  return (
    <>
      <PageHeader hindi="खाना" english="Food" />
      <PlanningNav current="food" />
      <SectionTabs base="general/food" part="overview" />
      <section className="panel">
        <h2>Who is eating</h2>
        <p className="hint">Home meals use the same daily headcount unless you choose a different source. Portion estimates include 10% extra. External functions are shown separately. Actuals count named guests marked arrived.</p>
        {days.length === 0 ? <p className="note">No days yet.</p> : null}
        {days.map((date, index) => {
          const open = openDates[date] ?? index === 0
          const day = dailyPlan(data, date)
          const menu = data.halwai.days.find((day) => day.date === date)
          return (
            <div className="fold-block" key={date}>
              <button type="button" className="fold-heading" aria-expanded={open} onClick={() => setOpenDates((current) => ({ ...current, [date]: !open }))}>
                <span>{formatDate(date)}</span><span className="fold-meta">{day.total} guests</span>
                <span className="fold-side">
                  <span className="fold-chev" aria-hidden="true">
                    {open ? '▾' : '▸'}
                  </span>
                </span>
              </button>
              {open ? (
                <div className="fold-body">
                  {day.events.map((event) => <div key={event.id}>{event.name} · {event.count} guests · {withBuffer(event.count)} portions</div>)}
                  {day.crewMeals > 0 && <div className="sub">{day.crewMeals} helpers included in home meals</div>}
                  <div className="room-current">Home · {day.diners} diners · {day.portions} portions per meal</div>
                  <div className="sub">On travel dates · {day.present} total · {eatingSummary(mealHeadcount(data, date, false))}</div>
                  <div className="sub">Actual: {eatingSummary(mealHeadcount(data, date, true))}</div>
                  {(menu?.meals ?? []).map((meal) => (
                    <p key={meal.id}>
                      <strong>{meal.meal || 'Meal'} · {mealLabel(day, meal)}</strong>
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

function FoodEditor() {
  const { data, update } = usePlanner()
  const [editing, setEditing] = useState<HalwaiDay | null>(null)
  return (
    <>
      <PageHeader hindi="खाना" english="Food · Preparation" />
      <GeneralNav current="food" />
      <SectionTabs base="general/food" part="prep" />
      <Daily />
      <details className="panel home-fold"><summary>Booking</summary>
        <p className="hint">Planning ends on {formatDate(planningEnd)}. Later menus and booking dates are retained for reference.</p>
        <div className="grid-2">
          <Field label="From" type="date" value={data.halwai.from} onChange={(from) => update((draft) => (draft.halwai.from = from))} />
          <Field label="To" type="date" value={data.halwai.to} onChange={(to) => update((draft) => (draft.halwai.to = to))} />
        </div>
      </details>
      <details className="panel home-fold"><summary>Menu by date <small>{data.halwai.days.length} days</small></summary>
        <div className="panel-bar">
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
            <details className="sub-fold" key={day.id}>
              <summary>{day.date ? formatDate(day.date) : 'Date not set'}</summary>
              <div>
                {day.date && <div className="sub">{day.date > planningEnd ? 'Outside planning dates' : dailyPlan(data, day.date).total + ' guests that day'}</div>}
                {(day.meals ?? []).map((meal) => (
                  <p key={meal.id}>
                    <strong>{meal.meal || 'Meal'}{day.date && day.date <= planningEnd && ' · ' + mealLabel(dailyPlan(data, day.date), meal)}</strong>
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
            </details>
          )
        })}
      </details>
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
  const { data } = usePlanner()
  const [draft, setDraft] = useState(day)
  const counts = dailyPlan(data, draft.date)
  function patchMeal(id: string, patch: Partial<MenuMeal>) {
    setDraft({ ...draft, meals: draft.meals.map((meal) => (meal.id === id ? { ...meal, ...patch } : meal)) })
  }
  return (
    <Sheet title="Menu day" onClose={onClose}>
      <Field label="Date" type="date" value={draft.date} onChange={(date) => setDraft({ ...draft, date })} />
      {draft.meals.map((meal) => (
        <div className="stay" key={meal.id}>
          <Field label="Meal" value={meal.meal} onChange={(name) => patchMeal(meal.id, { meal: name })} />
          {draft.date && draft.date <= planningEnd && <label className="field">
            <span>Meal headcount · {mealLabel(counts, meal)}</span>
            <select className="bare" value={meal.headcountSource ?? ''} onChange={(event) => patchMeal(meal.id, { headcountSource: event.target.value })}>
              <option value="">Auto · home dining · {counts.diners}</option>
              <option value="travel">Travel dates · {counts.present + counts.crewMeals}</option>
              {meal.headcountSource === 'home' && <option value="home">Home gathering · {counts.diners}</option>}
              <option value="daily">All diners · {counts.total + counts.crewMeals}</option>
              {counts.events.map((event) => <option key={event.id} value={event.id}>{event.name} · {event.count + counts.crewMeals}</option>)}
            </select>
            <small className="hint">Auto uses the same home count throughout the day. Choose a function only for a separate meal. Portions include 10% extra.</small>
          </label>}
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
          lede="Add each thing you need for the wedding, and mark it purchased or not."
        />
      )}
      <details className="panel home-fold"><summary>Shaadi saman <small>{data.saman.length} items</small></summary>
        {embedded ? <p className="note">Add each thing you need for the wedding, and mark it purchased or not.</p> : null}
        <PurchaseList noun="items" items={data.saman} onChange={(saman) => update((draft) => (draft.saman = saman))} />
      </details>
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
          lede="Compare what you have arranged with guest and overnight estimates."
        />
      )}
      <details className="panel home-fold"><summary>{embedded ? 'Tent and linen' : 'Booking'}</summary>
        <div className="grid-2">
          <Field label="From" type="date" value={tent.from} onChange={(from) => update((draft) => (draft.tent.from = from))} />
          <Field label="To" type="date" value={tent.to} onChange={(to) => update((draft) => (draft.tent.to = to))} />
        </div>
        <SupplyNeeds />
      </details>
      <details className="panel home-fold"><summary>Other counted items <small>{tent.items.length} items</small></summary>
        <div className="panel-bar">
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
      </details>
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
          lede="Track the online and printed designs separately. Change either status as the work moves."
        />
      )}
      <details className="panel home-fold"><summary>Card design <small>{[data.onlineCard,data.physicalCard].filter(x=>x==="done").length}/2 done</small></summary>
        {embedded ? <p className="note">Track the online and printed designs separately.</p> : null}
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
      </details>
    </>
  )
}
