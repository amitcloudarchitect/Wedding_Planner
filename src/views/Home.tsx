import { useState } from 'react'
import { plannedHeadcount, sumAttendance } from '../derive'
import { formatDate, shortVenue, telLinks } from '../format'
import { usePlanner } from '../store'
import type { Couple, FunctionId } from '../types'
import { Field, Ornament, Sheet } from '../ui'

const FUNCTION_ORDER: FunctionId[] = ['siddhant', 'mehendi', 'haldi', 'sangeet', 'lava']

export function Home() {
  const { data, update, reset, saveError, replace } = usePlanner()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<Couple>(data.couple)
  const shaadi = data.functions.find((fn) => fn.id === 'shaadi')
  const siddhant = data.functions.find((fn) => fn.id === 'siddhant')
  const combined = sumAttendance(data.people, 'sheetCombined')

  return (
    <>
      <header className="hero">
        <p className="eyebrow">Shubh vivah</p>
        <h1 className="couple-hi" lang="hi">
          {data.couple.lineHindi}
        </h1>
        <p className="couple-en">
          {data.couple.bride} &amp; {data.couple.groom}
        </p>
        <p className="hero-date">{shaadi?.date ? formatDate(shaadi.date) : 'Wedding date not set'}</p>
        <p className="hero-city">
          {data.couple.city}
          {data.couple.tradition ? ` · ${data.couple.tradition}` : ''}
        </p>
        <div className="parents">
          <span>{data.couple.brideParents}</span>
          <span>{data.couple.groomParents}</span>
        </div>
        {data.couple.blessing ? (
          <p className="quote" lang="hi">
            {data.couple.blessing}
          </p>
        ) : null}
        <button
          type="button"
          className="textish"
          style={{ marginTop: 14 }}
          onClick={() => {
            setDraft(data.couple)
            setEditing(true)
          }}
        >
          Edit names and hosts
        </button>
        <Ornament />
        <figure className="card-photo">
          <a href="#/siddhant">
            <img src="/siddhant-card.jpg" alt="Siddhant card for Aditi and Shivesh, New Delhi" />
          </a>
          <figcaption>
            Siddhant
            {siddhant?.date ? ` · ${formatDate(siddhant.date)}` : ''}
            {siddhant?.venue ? ` · ${shortVenue(siddhant.venue)}` : ''}
          </figcaption>
        </figure>
      </header>

      <section>
        <div className="section-head">
          <h2>
            <span className="hi" lang="hi">
              दिन
            </span>
            The days
          </h2>
          <p>Five gatherings before the wedding. Open any card to change the date, place, or list.</p>
        </div>
        <div className="fn-grid">
          {FUNCTION_ORDER.map((id) => {
            const fn = data.functions.find((item) => item.id === id)
            if (!fn) return null
            const count = plannedHeadcount(fn, data.people)
            const countLabel =
              fn.headcountOverride != null ? `${count} planned` : count > 0 ? `${count} from the guest list` : 'Headcount open'
            return (
              <a className="fn-card" href={`#/${fn.id}`} key={fn.id}>
                <span className="kicker" lang="hi">
                  {fn.nameHindi}
                </span>
                <span className="en">{fn.nameEnglish}</span>
                <span className="when">
                  {fn.date ? formatDate(fn.date) : 'Date open'}
                  {fn.time ? ` · ${fn.time}` : ''}
                </span>
                <span className="where">{shortVenue(fn.venue) || 'Venue open'}</span>
                <span className="count">{countLabel}</span>
              </a>
            )
          })}
        </div>
        {combined > 0 ? (
          <p className="note" style={{ marginTop: 12 }}>
            The guest sheet keeps haldi, sangeet, and kumram as one column: {combined} people on 21 February. Those three cards stay open until you split the households.
          </p>
        ) : null}
      </section>

      {shaadi ? (
        <section>
          <div className="section-head">
            <h2>
              <span className="hi" lang="hi">
                विवाह
              </span>
              The wedding day
            </h2>
          </div>
          <a className="ceremony" href="#/shaadi">
            <div>
              <h3 lang="hi">{shaadi.nameHindi}</h3>
              <p className="en">{formatDate(shaadi.date)}</p>
              <p>{shaadi.venue}</p>
              <p className="open">
                {plannedHeadcount(shaadi, data.people)} from the guest list · Open the day
              </p>
            </div>
            <div>
              <div className="schedule">
                {data.schedule.map((item) => (
                  <div key={item.id}>
                    <span>{item.label}</span>
                    <strong>{item.time || 'Time open'}</strong>
                  </div>
                ))}
              </div>
              {data.dressCode ? <span className="dress">{data.dressCode}</span> : null}
            </div>
          </a>
        </section>
      ) : null}

      <section>
        <div className="section-head">
          <h2>
            <span className="hi" lang="hi">
              तैयारी
            </span>
            Getting ready
          </h2>
          <p>Every list can be added to, edited, and removed. Nothing here is locked.</p>
        </div>
        <div className="prep-grid">
          <Prep href="#/people" hindi="मेहमान" english="People" detail={`${data.people.length} households from the guest sheet`} />
          <Prep href="#/kapda" hindi="कपड़ा" english="Clothes" detail={`${data.kapda.length} garments to buy`} />
          <Prep href="#/halwai" hindi="हलवाई" english="Halwai" detail={data.halwai.days.length ? `${data.halwai.days.length} menu days` : 'Menu still to be added'} />
          <Prep href="#/rooms" hindi="ठहराव" english="Rooms" detail={`${data.rooms.length} rooms at H. No. 82 and 83`} />
          <Prep href="#/invites" hindi="निमंत्रण" english="Invitations" detail="Who is invited, on paper and online" />
          <Prep href="#/saman" hindi="सामान" english="Shaadi saman" detail={data.saman.length ? `${data.saman.length} items` : 'List is waiting for items'} />
          <Prep href="#/tent" hindi="टेंट" english="Tent and linen" detail="Chairs, sheets, pillows, blankets" />
          <Prep
            href="#/cards"
            hindi="कार्ड"
            english="Card design"
            detail={`Online ${data.onlineCard === 'done' ? 'done' : 'open'} · physical ${data.physicalCard === 'done' ? 'done' : 'not done'}`}
          />
        </div>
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
        <span>{saveError ? 'Could not save in this browser.' : 'Saved in this browser.'}</span>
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
            if (window.confirm('Replace everything on this phone with the original lists?')) reset()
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

function Prep({ href, hindi, english, detail }: { href: string; hindi: string; english: string; detail: string }) {
  return (
    <a className="prep-card" href={href}>
      <span className="kicker" lang="hi">
        {hindi}
      </span>
      <span className="en">{english}</span>
      <span className="detail">{detail}</span>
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
