import { plannedHeadcount, sumAttendance } from '../derive'
import { formatDate, STATUS_LABEL } from '../format'
import { functionSlug } from '../routes'
import { functionTasks, statusCounts, taskRows } from '../status'
import { usePlanner } from '../store'
import type { WeddingFunction } from '../types'
import { StatusSelect } from '../ui'
import { VenueLink } from '../VenueLink'

export function Booking({ fn }: { fn: WeddingFunction }) {
  const { update } = usePlanner()
  return <section className="panel booking-row">
    <div><h2>Venue booking</h2>
      <VenueLink venue={fn.venue} /> · {formatDate(fn.date) || 'Date pending'} {fn.time}
    </div>
    <StatusSelect value={fn.venueBooking} onChange={status => update(draft => {
      const row = draft.functions.find(item => item.id === fn.id)
      if (row) row.venueBooking = status
    })} />
  </section>
}

export function BookingList() {
  const { data } = usePlanner()
  const booked = data.functions.filter(fn => fn.venueBooking === 'done').length
  return <details className="panel home-fold">
    <summary>Venue bookings <small>{booked} of {data.functions.length} done</small></summary>
    {data.functions.map(fn => <div className="booking-row" key={fn.id}>
      <div><strong>{fn.nameEnglish}</strong> · {formatDate(fn.date,true)}<br/><VenueLink venue={fn.venue}/></div>
      <a href={'#/'+functionSlug(fn.id)+'/prep'}>{STATUS_LABEL[fn.venueBooking]} →</a>
    </div>)}
  </details>
}

export function Ceremonies({ selected }: { selected?: WeddingFunction }) {
  const { data } = usePlanner()
  const tasks = taskRows(data)
  const list = selected ? [selected] : [...data.functions].sort((a,b) => (a.date || 'z').localeCompare(b.date || 'z'))
  return <>
    {!selected && <header className="cer-title"><h1>Functions</h1><p>Choose a ceremony for its schedule, guest details and checklist.</p></header>}
    <div className={selected ? 'cer-detail' : 'cer-grid'}>
      {list.map(fn => {
        const url = '#/'+functionSlug(fn.id)
        const rows = functionTasks(data,fn.id,tasks)
        const { done, progress, open } = statusCounts(rows)
        const percent = Math.round(100 * done / (rows.length || 1))
        const pending = rows.filter(r => r.status !== 'done')
        const count = plannedHeadcount(fn,data.people,data)
        const named = sumAttendance(data.people,fn.id)
        const rituals = rows.filter(r => r.area === 'Ritual materials')
        return <article className={'cer-card cer-'+fn.id} key={fn.id}>
          <header>
            <div>{formatDate(fn.date) || 'Date pending'} · {fn.time || 'Time pending'}</div>
            {selected ? <h1>{fn.nameEnglish}</h1> : <h2><a href={url}>{fn.nameEnglish} <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 16 16 4M5 4h11v11"/></svg></a></h2>}
            <div lang="hi">{fn.nameHindi}</div>
            <VenueLink venue={fn.venue}/>
          </header>
          <div className="cer-body">
            <div className="cer-numbers">
              <a href="#/general/guests"><b>{count}</b>Expected guests</a>
              <a href={url+'/prep'}><b>{progress+open}</b>Open tasks</a>
              <a href={url+'/prep'}><b>{percent}%</b>Complete</a>
            </div>
            <div className="cer-track"><i style={{width:percent+'%'}}/></div>
            <div className="cer-foot"><span>{done} of {rows.length} done · {progress} in progress</span>
              <a href={selected ? url+'/prep' : url}>{selected ? 'Open checklist' : 'View details'} →</a>
            </div>
            {selected && <>
              {fn.note && <p>{fn.note}</p>}
              {fn.id === 'blue' && data.dressCode && <p><strong>Dress code</strong> · {data.dressCode}</p>}
              <div className="cer-foot"><span>{named} named guests attending{fn.headcountOverride != null && !['shaadi','siddhant'].includes(fn.id) && ' · Manual total'}</span>
                {rituals.length > 0 && <a href="#/general/rituals/prep">Ritual materials · {rituals.filter(r => r.status === 'done').length}/{rituals.length} ready</a>}
              </div>
              {pending.length > 0 && <details className="cer-tasks" open>
                <summary>Pending actions ({pending.length})</summary>
                {pending.slice(0,3).map(r => <div className="cer-foot" key={r.id}><a href={r.href}>{r.name}</a><span>{STATUS_LABEL[r.status]}</span></div>)}
                {pending.length > 3 && <details><summary>Show {pending.length-3} more</summary>
                  {pending.slice(3).map(r => <div className="cer-foot" key={r.id}><a href={r.href}>{r.name}</a><span>{STATUS_LABEL[r.status]}</span></div>)}
                </details>}
              </details>}
            </>}
          </div>
        </article>
      })}
    </div>
  </>
}
