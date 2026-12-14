import { createContext, useContext, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { usePlanner } from './store'
import { dailyPlan, planningDates } from './derive'
import { formatDate } from './format'
import './tour.css'

export const StartTour = createContext<() => void>(() => {})

export function TourButton() {
  const start = useContext(StartTour)
  return <button type="button" className="tour-start" onClick={start}>
    <span aria-hidden="true">?</span> Guided tour
  </button>
}

const steps = [
  ['', '.prep-grid', 'Home', 'Start with the big picture',
    'This planner connects your guest list, ceremonies, meals, rooms and purchases. The three rings show completed tasks, finished clothes and assigned beds.',
    'Select a ring to see the work behind it. Expand Open actions for outstanding items.'],
  ['functions', '.cer-grid', 'Functions', 'Explore the ceremonies',
    'Each card shows the date, venue, expected guests and preparation progress. These pages are read-only.',
    'Choose a ceremony to see details. Select its venue for directions or Open checklist to make changes.'],
  ['vivah/prep', '.booking-row', 'Preparation › Shubh Vivah', 'Set up a ceremony',
    'Each ceremony has its own checklist. Venue booking records whether the booking is done, in progress or still pending.',
    'Expand Edit function details to change the date, time, venue or notes. For Shubh Vivah and Siddhant, enter the groom’s guest count under Guests.'],
  ['general/guests/prep', '.guest-directory', 'Preparation › Guest list › Manage', 'Add family and friends',
    'A group keeps related guests together. Open a group and choose Add member, or use Add group at the bottom of the list.',
    'Enter travel dates and check which ceremonies the person will attend. Set accommodation to No for a day visitor, then save.'],
  ['general/rooms/prep', '.room-work', 'Preparation › Accommodation', 'Find everyone a room',
    'Pending includes guests without a bed and guests who need to move because their room is reserved. Rooms shows the available room list.',
    'Open a group under Pending, select Assign and choose a room. To switch rooms later, find the guest under Assigned and choose Move.'],
  ['general/rooms/prep', '.crew-guide', 'Preparation › Accommodation', 'Include helpers and reserve spaces',
    'Use Helpers & crew for photographers, cooks or other teams. They count separately from wedding guests.',
    'Choose Add helper or team, enter dates and headcount, then choose meals and beds. Use Room & space uses for a store room, kitchen or other reservation.'],
  ['', '.daily-row', 'Home › Daily guest counts', 'Read the daily numbers',
    'Guests attending two ceremonies on one day count once. Home meals include 10% extra.',
    'Expand a date. Covered means beds assigned. Still needed means people waiting for beds. Guests leaving that day do not need a bed that night.'],
  ['general/food', '.panel', 'Planning › Food', 'Check meals and supplies',
    'Planning shows the quantities calculated from your guest list. Home meals include visitors present that day and crew who need food. Venue meals are listed separately.',
    'Open a date to review headcounts. Choose Manage to edit meals and dishes. Check Tent & linen in Daily guest counts for seating and bedding.'],
  ['general/clothes', '.panel', 'Planning › Clothes', 'Track clothes and ritual supplies',
    'The Clothes overview shows what has been given out. Ritual materials has a separate list of purchased and pending items by ceremony.',
    'Use the tabs to switch between Clothes and Ritual materials. Choose Manage to update the relevant list.'],
  ['general/activities', '.home-fold', 'Preparation › Activities & owners', 'Give each activity an owner',
    'For example, create “Collect guests from the station”, enter the person responsible and choose a planned date.',
    'Select Add activity, fill in the details and save. Dated work appears on Day at a glance. Update its status as work progresses.'],
  ['general/groom', '.home-fold', 'Preparation › Gifts for the Groom', 'Track gifts through handover',
    'Buying a gift and giving it to the groom are separate steps. Record the owner and planned date so the family can follow up.',
    'Choose Add item. Mark it Purchased when bought and Given when handed over.'],
  ['day', '.gl-head', 'Day at a glance', 'Run the wedding day by day',
    'Pick a date to see ceremonies, meals, arrivals, departures, beds and activities together. The heading follows the day’s functions.',
    'Use the calendar or left and right arrows. Follow a pending item to its checklist, or select Beds assigned to manage rooms.'],
  ['reports/tasks', '.panel', 'Reports › Tasks and purchases', 'Check what’s left',
    'Filter the report by status to see which tasks still need attention. The other reports cover guests, rooms, clothes and food.',
    'Choose Open page to use this report, or Finish to return to where you started. You can replay the tour from the menu at any time.'],
] as const

export function Tour({ renderPage, close }: { renderPage: (path: string) => ReactNode; close: () => void }) {
  const [index, setIndex] = useState(0)
  const [path, targetSelector, section, title, explanation, tip] = steps[index]
  const { data } = usePlanner()
  const haldi = data.functions.find(f => f.id === 'haldi')?.date
  const sample = targetSelector === '.daily-row' && haldi && planningDates(data).includes(haldi)
    ? dailyPlan(data, haldi) : null
  const selector = sample ? `.daily-row[data-date="${sample.date}"]` : targetSelector
  const description = sample
    ? `On ${formatDate(sample.date, true)}, count each guest once across functions.${sample.crewMeals ? ` Meals include ${sample.crewMeals} crew.` : ""} For ${sample.diners} home diners, plan ${sample.portions} portions per meal with 10% extra. With ${sample.batches} dining batches, that’s ${sample.seats} chairs.`
    : explanation
  const dialog = useRef<HTMLDialogElement>(null)
  const preview = useRef<HTMLDivElement>(null)
  const copy = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const node = dialog.current!
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    node.showModal()
    const stop = () => close()
    window.addEventListener('hashchange', stop)
    return () => {
      window.removeEventListener('hashchange', stop)
      node.close()
      document.body.style.overflow = overflow
    }
  }, [close])

  useLayoutEffect(() => {
    const box = preview.current!
    const target = box.querySelector<HTMLElement>(selector)
    copy.current!.scrollTop = 0
    if (!target) return
    for (let el: HTMLElement | null = target; el && el !== box; el = el.parentElement) {
      if (el instanceof HTMLDetailsElement) el.open = true
    }
    target.classList.add('tour-highlight')
    box.scrollTop += target.getBoundingClientRect().top - box.getBoundingClientRect().top - 12
    return () => target.classList.remove('tour-highlight')
  }, [index, selector])

  function visit() {
    close()
    window.location.hash = '/' + path
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const el = document.querySelector<HTMLElement>('main ' + selector)
      if (!el) return
      for (let node: HTMLElement | null = el; node; node = node.parentElement) {
        if (node instanceof HTMLDetailsElement) node.open = true
      }
      el.scrollIntoView({ block: 'center' })
    }))
  }
  const last = index === steps.length - 1
  return <dialog ref={dialog} className="tour" aria-label="Guided tour" onCancel={close}
    onKeyDown={event => {
      if (!['ArrowLeft','ArrowRight'].includes(event.key)) return
      event.stopPropagation()
      if (event.target instanceof HTMLSelectElement || event.altKey || event.metaKey) return
      event.preventDefault()
      setIndex(i => Math.max(0, Math.min(steps.length - 1, i + (event.key === 'ArrowRight' ? 1 : -1))))
    }}>
    <div className="tour-bar">
      <select aria-label="Jump to a tour topic" value={index} onChange={e => setIndex(Number(e.target.value))}>
        {steps.map((step, i) => <option key={step[3]} value={i}>{i+1}. {step[3]}</option>)}
      </select>
      <button type="button" onClick={close}>Exit tour</button>
    </div>
    <progress aria-label="Tour progress" value={index+1} max={steps.length} />
    <div className="tour-layout">
      <div className="tour-example">
        <div>Read-only preview · {section}</div>
        <div className="tour-preview" ref={preview} tabIndex={0} aria-label="Scroll the page preview">
          <div inert key={index}>{renderPage(path)}</div>
        </div>
      </div>
      <div className="tour-copy" ref={copy} aria-live="polite" aria-atomic="true">
        <small>Guided tour · {index+1} of {steps.length}</small>
        <h2>{title}</h2>
        <p>{description}</p>
        <p>{tip}</p>
      </div>
    </div>
    <div className="tour-controls">
      <button className="btn ghost" disabled={!index} onClick={() => setIndex(index-1)}>Back</button>
      <button className="textish" onClick={visit}>Open page</button>
      <button className="btn" onClick={() => last ? close() : setIndex(index+1)}>{last ? 'Finish' : 'Next'}</button>
    </div>
  </dialog>
}
