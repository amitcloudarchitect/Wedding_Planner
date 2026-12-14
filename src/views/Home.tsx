import { TourButton } from '../Tour'
import { crewLodging } from '../spaces'
import { Daily } from './Daily'
import { VenueLink, VenuePins } from '../VenueLink'
import { plannedHeadcount, presentGuests } from '../derive'
import { formatDate, telLinks } from '../format'
import { FUNCTION_NAV } from '../routes'
import { openNotes, statusCounts, taskRows } from '../status'
import { usePlanner, invitationView } from '../store'
import { useEffect, useState } from 'react'

function Countdown({ date }: { date: string }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const tick = window.setInterval(() => setNow(Date.now()), 60000)
    return () => window.clearInterval(tick)
  }, [])
  const today = new Date(now + 330 * 60000).toISOString().slice(0, 10)
  const days = (Date.parse(date) - Date.parse(today)) / 86400000
  if (!Number.isFinite(days) || days < 0) return null
  return <span className="countdown">{days === 0 ? 'Wedding day' : days === 1 ? 'Wedding tomorrow' : days + ' days to go'}</span>
}

export function Home() {
  const { data, reset, saveError, replace, shared } = usePlanner()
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
    <div className="home-dashboard">
      <header className="dash-hero">
        <img className="home-logo" src="/home-logo.png" alt="Aditi and Shivesh" />
        <p className="eyebrow">Shubh Vivah</p>
        <h1 className="couple-hi" lang="hi">
          {data.couple.lineHindi}
        </h1>
        <p className="couple-en">
          {data.couple.bride} &amp; {data.couple.groom}
        </p>
        <p className="hero-date">{shaadi?.date ? formatDate(shaadi.date) : 'Wedding date not set'}</p>
        <p className="hero-city">{shaadi?.venue ? <VenueLink venue={shaadi.venue} hero /> : data.couple.city}</p>
      </header>
      <nav className="invitation-links" aria-label="Wedding shortcuts">
        <a href="#/functions">All functions</a>
        {shaadi?.date && <Countdown date={shaadi.date} />}
        <a href="#/day">Day at a glance</a>
      </nav>
      {!invitationView && <a className="download-app" href="/install/app/">
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/></svg>
        Download app
      </a>}
      <TourButton />
      <details className="panel home-fold" open>
        <summary>Preparation status</summary>
        <div className="prep-grid">
          <ProgressCard label="Tasks & purchases" counts={other} href="#/reports/tasks" />
          <ProgressCard label="Clothes" counts={clothes} href="#/general/clothes" />
          <ProgressCard label="Accommodation" href="#/general/rooms/prep" lodging
            counts={{ done: assigned + crew.assigned, progress: 0, open: needsBed.length - assigned + crew.pending }} />
        </div>
        <div className="home-actions">
          <a href="#/general">Preparation overview</a>
          <a href="#/reports/tasks">Full task report →</a>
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

    </div>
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
