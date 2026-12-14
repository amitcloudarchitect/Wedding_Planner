import { useState } from 'react'
import { formatDate, uid } from '../format'
import { crewLodging, reservation, roomUses, spaceUses, teamCount } from '../spaces'
import { usePlanner } from '../store'
import type { CrewTeam, Room } from '../types'
import { Field, NumberField, Sheet } from '../ui'

function label(room: Room) {
  return [room.code, room.name].filter(Boolean).join(' · ')
}

export function Crew({ editable = false }: { editable?: boolean }) {
  const { data, update } = usePlanner()
  const teams = data.crew ?? []
  const [draft, setDraft] = useState<CrewTeam | null>(null)
  const lodging = crewLodging(data)
  const name = (id: string) => {
    const room = data.rooms.find((row) => row.id === id)
    return room && label(room)
  }
  const others = draft ? { ...data, crew: teams.filter((team) => team.id !== draft.id) } : data
  const blocked = (id: string) => draft && id && roomUses(others).find((row) =>
    row.roomId === id && (!row.to || row.to >= draft.arrival) && (!row.from || row.from <= draft.departure))
  const unavailable = (id: string) => draft && id && (id === draft.workRoomId || reservation(others, id, draft))
  const valid = draft && draft.role.trim() && Number.isSafeInteger(draft.count) && draft.count > 0 && draft.arrival && draft.departure &&
    draft.departure >= draft.arrival && !blocked(draft.workRoomId) &&
    (!draft.overnight || (draft.arrival < draft.departure && !unavailable(draft.roomId)))

  function save() {
    if (!draft || !valid) return
    const next = { ...draft, role: draft.role.trim(), roomId: draft.overnight ? draft.roomId : '',
      workspace: draft.workRoomId ? '' : draft.workspace.trim() }
    update((plan) => {
      const list = plan.crew ??= []
      const i = list.findIndex((team) => team.id === next.id)
      if (i < 0) list.push(next)
      else list[i] = next
    })
    setDraft(null)
  }

  if (!editable && !teams.length) return null
  return <details className="panel home-fold crew-guide">
    <summary>Helpers & crew <small>{lodging.pending ? `${lodging.pending} need beds` : teams.length ? `${teams.length} teams` : 'Add team'}</small></summary>
    <p className="hint">Add one person or a team sharing the same dates and arrangements. Split a team into separate entries for different rooms.</p>
    {teams.length > 0 && <p>{teamCount(teams)} helpers · {lodging.assigned} beds assigned · {lodging.pending} pending</p>}
    {teams.map((team) => {
      const conflict = reservation(data, team.roomId, team)
      return <article key={team.id} className="guest-line">
        <div>
          <strong>{team.role} · {team.count}</strong>
          <div>{formatDate(team.arrival, true)} – {formatDate(team.departure, true)} · {team.meals ? 'Meals included' : 'No meals'}</div>
          {(team.workRoomId || team.workspace) && <div className="sub">Workspace · {name(team.workRoomId) || team.workspace}</div>}
          {team.overnight ? <div className={conflict || !name(team.roomId) ? 'conflict' : 'room-current'}>
            {conflict ? 'Move needed · ' + conflict.purpose : name(team.roomId) || 'Room pending'}
          </div> : <div className="sub">Day only</div>}
        </div>
        {editable && <div className="guest-tools">
          <button className="btn ghost tiny" onClick={() => setDraft(team)}>{team.overnight && !team.roomId ? 'Assign room' : 'Edit'}</button>
          <button className="btn ghost tiny" onClick={() => {
            if (window.confirm(`Remove ${team.role} and release their space?`)) {
              update((plan) => { plan.crew = plan.crew?.filter((row) => row.id !== team.id) })
            }
          }}>Remove</button>
        </div>}
      </article>
    })}
    {editable ? <button className="btn tiny" onClick={() => setDraft({
      id: uid('crew'), count: 1, role: '', arrival: '', departure: '', workspace: '', workRoomId: '', roomId: '', meals: true, overnight: false,
    })}>Add helper or team</button> : <a href="#/general/rooms/prep">Manage helpers</a>}
    {draft && <Sheet title="Helper or team" onClose={() => setDraft(null)}>
      <label className="field"><span>Role or team name</span>
        <input list="crew-roles" className="bare" value={draft.role} onChange={(e) => setDraft({ ...draft, role: e.target.value })} />
        <datalist id="crew-roles">{['Photographers', 'Reel designers', 'Cooks', 'Helpers', 'Decorators', 'Drivers'].map((role) => <option key={role}>{role}</option>)}</datalist>
      </label>
      <NumberField label="Number of people" value={draft.count || null} onChange={(count) => setDraft({ ...draft, count: count ?? 0 })} />
      <div className="grid-2">
        <Field label="Arrival" type="date" value={draft.arrival} onChange={(arrival) => setDraft({ ...draft, arrival })} />
        <Field label="Departure" type="date" value={draft.departure} onChange={(departure) => setDraft({ ...draft, departure })} />
      </div>
      {draft.departure && draft.departure < draft.arrival && <p role="alert">Departure must be on or after arrival.</p>}
      <label className="checkline"><input type="checkbox" checked={draft.meals} onChange={(e) => setDraft({ ...draft, meals: e.target.checked })} />Include meals through departure day</label>
      <label className="field"><span>Workspace</span>
        <select className="bare" value={draft.workRoomId} onChange={(e) => setDraft({ ...draft, workRoomId: e.target.value })}>
          <option value="">Shared area or none</option>
          {data.rooms.map((room) => <option key={room.id} value={room.id} disabled={!!blocked(room.id)}>{label(room)}{blocked(room.id) ? ' · Reserved' : ''}</option>)}
        </select>
        <small className="hint">A dedicated room is reserved through departure day. Overlapping stays will be flagged for a move.</small>
      </label>
      {blocked(draft.workRoomId) && <p role="alert">This workspace overlaps an existing reservation.</p>}
      {!draft.workRoomId && <label className="field"><span>Shared area (optional)</span>
        <input className="bare" list="crew-spaces" value={draft.workspace} onChange={(e) => setDraft({ ...draft, workspace: e.target.value })} />
        <datalist id="crew-spaces">{spaceUses(data).map((use) => <option key={use.id} value={use.space} />)}</datalist>
      </label>}
      <label className="checkline"><input type="checkbox" checked={draft.overnight} onChange={(e) => setDraft({ ...draft, overnight: e.target.checked })} />Overnight accommodation required</label>
      {draft.overnight && <>
        <label className="field"><span>Sleeping room</span>
          <select className="bare" value={draft.roomId} onChange={(e) => setDraft({ ...draft, roomId: e.target.value })}>
            <option value="">Assign later</option>
            {data.rooms.map((room) => <option key={room.id} value={room.id} disabled={!!unavailable(room.id)}>{label(room)}{unavailable(room.id) ? ' · Reserved' : ''}</option>)}
          </select>
        </label>
        {draft.departure && draft.arrival === draft.departure && <p role="alert">For an overnight stay, choose a later departure date.</p>}
        {!!unavailable(draft.roomId) && <p role="alert">Choose a different sleeping room or assign later.</p>}
      </>}
      <button className="btn" disabled={!valid} onClick={save}>Save team</button>
    </Sheet>}
  </details>
}
