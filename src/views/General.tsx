import { BookingList } from './Ceremonies'
import { FUNCTION_NAV } from '../routes'
import { useState } from 'react'
import { usePlanner } from '../store'
import type { Couple } from '../types'
import { PageHeader, Field, Sheet } from '../ui'
import { GeneralNav } from './DayPlan'

const SECTIONS = [
  ['Activities & owners', '#/general/activities'],
  ['Gifts for the Groom', '#/general/groom'],
  ['Food', '#/general/food/prep'],
  ['Guest list', '#/general/guests'],
  ['Accommodation', '#/general/rooms/prep'],
  ['Clothes', '#/general/clothes/prep'],
  ['Ritual materials', '#/general/rituals/prep'],
] as const

export function GeneralOverview() {
  const { data, update } = usePlanner()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<Couple>(data.couple)

  return (
    <>
      <PageHeader hindi="तैयारी" english="Preparation" />
      <GeneralNav current="overview" />
      <BookingList />
      <section className="panel">
        <h2>Function checklists</h2>
        <div className="checklist-links">
          {FUNCTION_NAV.map(fn => <a className="btn ghost" key={fn.id} href={`#/${fn.slug}/prep`}>{fn.label}</a>)}
        </div>
      </section>
      <section className="panel">
        <h2>Shared preparation</h2>
        <ul className="open-list">
          {SECTIONS.map(([label, href]) => (
            <li key={href}>
              <a href={href}>{label}</a>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="textish"
          onClick={() => {
            setDraft(data.couple)
            setEditing(true)
          }}
        >
          Edit names and hosts
        </button>
      {editing ? (
        <Sheet title="Names and hosts" onClose={() => setEditing(false)}>
          <Field label="Hindi line" value={draft.lineHindi} onChange={(lineHindi) => setDraft({ ...draft, lineHindi })} />
          <div className="grid-2">
            <Field label="Bride" value={draft.bride} onChange={(bride) => setDraft({ ...draft, bride })} />
            <Field label="Groom" value={draft.groom} onChange={(groom) => setDraft({ ...draft, groom })} />
          </div>
          <Field label="Bride's parents" value={draft.brideParents} onChange={(brideParents) => setDraft({ ...draft, brideParents })} />
          <Field label="Groom's parents" value={draft.groomParents} onChange={(groomParents) => setDraft({ ...draft, groomParents })} />
          <div className="grid-2">
            <Field label="City" value={draft.city} onChange={(city) => setDraft({ ...draft, city })} />
            <Field label="Tradition" value={draft.tradition} onChange={(tradition) => setDraft({ ...draft, tradition })} />
          </div>
          <Field label="Blessing" textarea value={draft.blessing} onChange={(blessing) => setDraft({ ...draft, blessing })} />
          <Field label="Hosts" value={draft.hosts} onChange={(hosts) => setDraft({ ...draft, hosts })} />
          <Field label="Host place" value={draft.hostPlace} onChange={(hostPlace) => setDraft({ ...draft, hostPlace })} />
          <Field label="Phones" value={draft.phones} onChange={(phones) => setDraft({ ...draft, phones })} hint="Separate numbers with a comma." />
          <button
            type="button"
            className="btn"
            onClick={() => {
              update((draftData) => {
                draftData.couple = draft
              })
              setEditing(false)
            }}
          >
            Save
          </button>
        </Sheet>
      ) : null}

      </section>
    </>
  )
}
