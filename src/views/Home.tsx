import { useState } from 'react'
import { plannedHeadcount } from '../derive'
import { formatDate, partySize, shortVenue, telLinks } from '../format'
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
  const named = data.people.reduce((sum, person) => sum + person.members.length, 0)
  const counted = data.people.reduce((sum, person) => sum + (partySize(person) ?? 0), 0)
  const assigned = data.rooms.reduce((sum, room) => sum + room.stays.length, 0)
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
        <p className="hero-city">{shortVenue(shaadi?.venue ?? '') || data.couple.city}</p>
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

      <section className="panel">
        <h2>Function dates</h2>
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
                    <td data-label="Venue">{shortVenue(fn.venue) || 'Venue open'}</td>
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
        <p className="note">Siddhant and Shubh Vivah show estimated guests: bride’s side is named guests marked as coming plus the people-only household counts, plus the groom’s side you type. Lava Bhujai adds the people-only Kumram and Lava Bhujai counts to the named people. Other functions count named people marked as coming.</p>
      </section>

      <section className="panel">
        <div className="panel-bar">
          <h2>Guest totals</h2>
          <a className="btn ghost tiny" href="#/general/guests">
            Guest list
          </a>
        </div>
        <div className="stats">
          <div className="stat">
            <b>{data.people.length}</b>
            <span>Households</span>
          </div>
          <div className="stat">
            <b>{named}</b>
            <span>Named people</span>
          </div>
          <div className="stat">
            <b>{counted}</b>
            <span>People counted</span>
          </div>
        </div>
        <div className="stats">
          {FUNCTION_NAV.map((entry) => {
            const fn = data.functions.find((item) => item.id === entry.id)
            if (!fn) return null
            return (
              <div className="stat" key={fn.id}>
                <b>{plannedHeadcount(fn, data.people, data)}</b>
                <span>{entry.label}</span>
              </div>
            )
          })}
        </div>
      </section>

      <section className="panel">
        <div className="panel-bar">
          <h2>Preparation status</h2>
          <a className="btn ghost tiny" href="#/reports/tasks">
            Full report
          </a>
        </div>
        <Meter label="Tasks and purchases" counts={other} />
        <Meter label="Clothes" counts={clothes} />
      </section>

      <section className="panel">
        <div className="panel-bar">
          <h2>Rooms</h2>
          <a className="btn ghost tiny" href="#/general/rooms">
            Accommodation
          </a>
        </div>
        <p className="note">
          {assigned} {assigned === 1 ? 'person' : 'people'} assigned in {data.rooms.filter((room) => room.stays.length > 0).length} of {data.rooms.length} rooms.
        </p>
        {data.rooms.map((room) => (
          <div className="sub" key={room.id}>
            <strong>
              {room.code ? `${room.code} · ` : ''}
              {room.name || 'Untitled room'}
            </strong>
            {room.stays.length === 0 ? ' · empty' : ` · ${room.stays.length}`}
          </div>
        ))}
      </section>

      <section className="panel">
        <h2>Still open</h2>
        {open.length === 0 ? <p className="note">Nothing on the lists is waiting.</p> : null}
        <ul className="open-list">
          {open.map((item) => (
            <li key={item.id}>
              <a href={item.href}>{item.text}</a>
            </li>
          ))}
        </ul>
      </section>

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

function Meter({ label, counts }: { label: string; counts: { done: number; progress: number; open: number } }) {
  const total = counts.done + counts.progress + counts.open
  const width = (value: number) => (total ? `${(value / total) * 100}%` : '0%')
  return (
    <div className="meter-block">
      <div className="panel-bar">
        <h3>{label}</h3>
        <span className="hint">
          {counts.done} done · {counts.progress} in progress · {counts.open} not done
        </span>
      </div>
      <div className="meter" aria-hidden="true">
        <span className="done" style={{ width: width(counts.done) }} />
        <span className="progress" style={{ width: width(counts.progress) }} />
        <span className="open" style={{ width: width(counts.open) }} />
      </div>
    </div>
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
