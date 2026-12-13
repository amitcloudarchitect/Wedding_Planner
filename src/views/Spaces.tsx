import { useState } from 'react'
import { formatDate, uid } from '../format'
import { roomUses, spaceUses } from '../spaces'
import { usePlanner } from '../store'
import type { SpaceUse } from '../types'
import { Field, Sheet } from '../ui'

export function Spaces() {
  const { data, update } = usePlanner()
  const [draft, setDraft] = useState<SpaceUse | null>(null)
  const uses = spaceUses(data)
  const overlap = draft && roomUses(data).some((row) => row.id !== draft.id &&
    (draft.roomId ? row.roomId === draft.roomId : !row.roomId && row.space.toLowerCase() === draft.space.trim().toLowerCase()) &&
    (!row.to || !draft.from || row.to >= draft.from) && (!draft.to || !row.from || draft.to >= row.from))
  return <details className="panel home-fold">
    <summary>Room & space uses <small>{uses.length} reserved</small></summary>
    <p className="hint">Reserved rooms cannot take overnight guests during these dates. Other rooms remain available for sleeping.</p>
    {uses.map((row) => (
      <div className="guest-line" key={row.id}>
        <div>
          <strong>{data.rooms.find((room) => room.id === row.roomId)?.name || row.space}</strong>
          <div>{row.purpose}</div>
          <div className="sub">{!row.from && !row.to ? 'All dates' :
            [row.from && 'From ' + formatDate(row.from), row.to && 'Through ' + formatDate(row.to)].filter(Boolean).join(' · ')}</div>
        </div>
        <div className="guest-tools">
          <button className="btn ghost tiny" onClick={() => setDraft(row)}>Edit</button>
          <button className="btn ghost tiny" onClick={() => {
            if (window.confirm(`Release ${row.space} from use as ${row.purpose}?`)) {
              update((plan) => { plan.spaceUses = spaceUses(plan).filter((use) => use.id !== row.id) })
            }
          }}>Release</button>
        </div>
      </div>
    ))}
    <button className="btn tiny" onClick={() => setDraft({ id: uid('use'), roomId: '', space: '', purpose: '', from: '', to: '' })}>Reserve a space</button>
    {draft && <Sheet title="Room or space use" onClose={() => setDraft(null)}>
      <label className="field"><span>Room</span>
        <select className="bare" value={draft.roomId} onChange={(event) => {
          const room = data.rooms.find((item) => item.id === event.target.value)
          setDraft({ ...draft, roomId: room?.id ?? '', space: room?.name || room?.code || '' })
        }}>
          <option value="">Other space</option>
          {data.rooms.map((room) => <option key={room.id} value={room.id}>{room.code} · {room.name}</option>)}
        </select>
      </label>
      {!draft.roomId && <Field label="Space name" value={draft.space} onChange={(space) => setDraft({ ...draft, space })} />}
      <Field label="Purpose" value={draft.purpose} onChange={(purpose) => setDraft({ ...draft, purpose })} />
      <div className="grid-2">
        <Field label="From" type="date" value={draft.from} onChange={(from) => setDraft({ ...draft, from })} />
        <Field label="Through" type="date" value={draft.to} onChange={(to) => setDraft({ ...draft, to })} />
      </div>
      <p className="hint">Leave both dates blank for all dates. Any affected guests will appear under Pending for a move.</p>
      {overlap && <p role="alert">This space is already reserved during that period.</p>}
      {draft.from && draft.to && draft.from > draft.to && <p role="alert">The end date must be on or after the start date.</p>}
      <button className="btn" disabled={!draft.space.trim() || !draft.purpose.trim() || !!overlap || !!(draft.to && draft.from > draft.to)}
        onClick={() => {
          update((plan) => { plan.spaceUses = [...spaceUses(plan).filter((row) => row.id !== draft.id), draft] })
          setDraft(null)
        }}>Save purpose</button>
    </Sheet>}
  </details>
}
