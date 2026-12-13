import { crewLodging } from '../spaces'
import { Daily } from './Daily'
import { VenueLink, VenuePins } from '../VenueLink'
import { useState } from 'react'
import { plannedHeadcount, presentGuests } from '../derive'
import { formatDate, telLinks } from '../format'
import { FUNCTION_NAV } from '../routes'
import { openNotes, statusCounts, taskRows } from '../status'
import { usePlanner } from '../store'
import type { Couple } from '../types'
import { Field, Ornament, Sheet } from '../ui'

export function Home() {
  const { data, update, reset, saveError, replace, shared } = usePlanner()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<Couple>(data.couple)
  const shaadi = data.functions.find((fn) => fn.id === 'shaadi')
  const tasks = taskRows(data)
  const clothes = statusCounts(tasks.filter((row) => row.area === 'Clothes'))
  const other = statusCounts(tasks.filter((row) => row.area !== 'Clothes'))
  const guests = presentGuests(data)
  const needsBed = guests.filter((guest) => guest.accommodationRequired)
  const crew = crewLodging(data)
  const assigned = needsBed.filter((guest) => guest.room && !guest.conflict).length
  const events = FUNCTION_NAV.flatMap((entry) => {
    const fn = data.functions.find((item) => item.id === entry.id)
    return fn ? [{ ...entry, count: plannedHeadcount(fn, data.people, data) }] : []
  })
  const peak = Math.max(1, ...events.map((event) => event.count))
  const open = openNotes(data)

  return (
    <>
      <header className="dash-hero">
        <img className="home-logo" src="/home-logo.png" alt="Aditi and Shivesh" />
        <p className="eyebrow">Shubh vivah</p>
        <h1 className="couple-hi" lang="hi">
          {data.couple.lineHindi}
        </h1>
        <p className="couple-en">
          {data.couple.bride} &amp; {data.couple.groom}
        </p>
        <p className="hero-date">{shaadi?.date ? formatDate(shaadi.date) : 'Wedding date not set'}</p>
        <p className="hero-city">{shaadi?.venue ? <VenueLink venue={shaadi.venue} hero /> : data.couple.city}</p>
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
      </header>
      <Ornament />
      <details className="panel home-fold" open>
        <summary>Preparation status</summary>
        <div className="panel-bar">
          <a className="btn ghost tiny" href="#/reports/tasks">Full report</a>
        </div>
        <div className="prep-grid">
          <ProgressCard label="Tasks & purchases" counts={other} href="#/reports/tasks" />
          <ProgressCard label="Clothes" counts={clothes} href="#/general/clothes" />
          <ProgressCard label="Accommodation" href="#/general/rooms/prep" lodging
            counts={{ done: assigned + crew.assigned, progress: 0, open: needsBed.length - assigned + crew.pending }} />
        </div>
      </details>
      <Daily />
      <details className="panel home-fold">
        <summary>Open actions <small>{open.length}</small></summary>
        {open.length === 0 ? <p className="note">Nothing on the lists is waiting.</p> : null}
        <ul className="open-list">
          {open.map((item) => (
            <li key={item.id}>
              <a href={item.href}>{item.text}</a>
              {item.detail && <div className="sub">{item.detail}</div>}
            </li>
          ))}
        </ul>
      </details>

      <details className="panel home-fold">
        <summary>Guests by function</summary>
        <div className="panel-bar">
          <a className="btn ghost tiny" href="#/general/guests/prep">Guest list</a>
        </div>
        <div className="attendance-chart">
          {events.map((event) => (
            <a key={event.id} href={`#/${event.slug}`}>
              <span>{event.label}</span>
              <span className="guest-track"><i style={{ width: `${100 * event.count / peak}%` }} /></span>
              <strong>{event.count}</strong>
            </a>
          ))}
        </div>
        <p className="hint">Each bar shows one function. Guests may attend more than one.</p>
      </details>

      <details className="panel home-fold">
        <summary>Function dates <small>{data.functions.length} functions</small></summary>
        <div className="table-scroll">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Function</th>
                <th>Date</th>
                <th>Time</th>
                <th>Venue</th>
                <th>Guests</th>
              </tr>
            </thead>
            <tbody>
              {FUNCTION_NAV.map((entry) => {
                const fn = data.functions.find((item) => item.id === entry.id)
                if (!fn) return null
                const count = plannedHeadcount(fn, data.people, data)
                return (
                  <tr key={fn.id}>
                    <td data-label="Function">
                      <a href={`#/${entry.slug}`}>{entry.label}</a>
                    </td>
                    <td data-label="Date">{fn.date ? formatDate(fn.date) : 'Date open'}</td>
                    <td data-label="Time">{fn.time || '—'}</td>
                    <td data-label="Venue"><VenueLink venue={fn.venue} /></td>
                    <td data-label="Guests">
                      {count}
                      {fn.id !== 'siddhant' && fn.id !== 'shaadi' && fn.headcountOverride != null ? ' manual' : ''}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <VenuePins />
        <p className="note">Siddhant and Shubh Vivah show estimated guests: bride’s side is named guests marked as coming plus the people-only household counts, plus the groom’s side you type. Lava bhujai & Kumram adds the people-only sheet counts to the named people. Other functions count named people marked as coming.</p>
      </details>

      <footer className="hosts">
        <p className="hi" lang="hi">
          {data.couple.hosts}
        </p>
        <p lang="hi">{data.couple.hostPlace}</p>
        <div className="phones">
          {telLinks(data.couple.phones).map((phone) => (
            <a key={phone} href={`tel:${phone.replace(/\s/g, '')}`}>
              {phone}
            </a>
          ))}
        </div>
      </footer>

      <div className="footer">
        <span>
          {saveError
            ? 'Could not reach the shared plan.'
            : shared
              ? 'Saved for every browser.'
              : 'Nothing is saved on the server yet.'}
        </span>
        <button type="button" onClick={() => download(JSON.stringify(data, null, 2))}>
          Download backup
        </button>
        <label className="textish">
          Restore backup
          <input
            type="file"
            accept="application/json"
            hidden
            onChange={async (event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (!file) return
              try {
                const parsed = JSON.parse(await file.text())
                if (!parsed?.people || !parsed?.functions) throw new Error('incomplete')
                replace(parsed)
              } catch {
                window.alert('That file is not a wedding planner backup.')
              }
            }}
          />
        </label>
        <button
          type="button"
          onClick={() => {
            if (window.confirm('Replace the shared plan with the original lists? Every browser will see the original lists.')) reset()
          }}
        >
          Reset to the original lists
        </button>
      </div>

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
    </>
  )
}

function ProgressCard({ label, counts, href, lodging }: {
  label: string
  counts: { done: number; progress: number; open: number }
  href: string
  lodging?: boolean
}) {
  const total = counts.done + counts.progress + counts.open
  const percent = total ? 100 * counts.done / total : 0
  const started = total ? 100 * (counts.done + counts.progress) / total : 0
  return (
    <a className="prep-card" href={href}>
      <strong>{label} <svg aria-hidden="true" width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M5 15 15 5M5 5h10v10" /></svg></strong>
      <div className="prep-ring" style={{
        background: `conic-gradient(var(--accent) ${percent}%, #d6aa60 ${percent}% ${started}%, #eee3d6 ${started}%)`,
      }}>
        <b>{total ? Math.floor(100 * counts.done / total) + '%' : '—'}</b>
      </div>
      <div>
        <b>{counts.done} of {total} {lodging ? 'assigned' : 'done'}</b>
        <small>{lodging ? `${counts.open} awaiting assignment` : `${counts.progress} in progress · ${counts.open} to start`}</small>
      </div>
    </a>
  )
}

function download(contents: string) {
  const blob = new Blob([contents], { type: 'application/json' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = 'aditi-shivesh-vivah.json'
  link.click()
  URL.revokeObjectURL(link.href)
}
