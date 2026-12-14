import { functionEstimate, brideSideCount } from '../derive'
import { usePlanner } from '../store'
import { NumberField } from '../ui'

export function GuestEstimate({ functionId, readOnly = false }: { readOnly?: boolean; functionId: 'siddhant' | 'shaadi' }) {
  const { data, update } = usePlanner()
  const bride = brideSideCount(data.people, functionId)
  const groom = functionId === 'siddhant' ? data.siddhant.groomSide : data.shaadiGuests.groomSide
  const estimate = functionEstimate(data, functionId)

  if (readOnly) return (
    <section className="panel">
      <h2>Guest estimate</h2>
      <div className="cer-numbers">
        <div><b>{bride}</b>Bride’s side</div>
        <div><b>{groom ?? '—'}</b>Groom’s side</div>
        <div><b>{estimate}</b>Total</div>
      </div>
    </section>
  )

  function setGroom(groomSide: number | null) {
    update((draft) => {
      if (functionId === 'siddhant') draft.siddhant.groomSide = groomSide
      else draft.shaadiGuests.groomSide = groomSide
    })
  }

  return (
    <details className="panel home-fold"><summary>Guests <small>{estimate} expected</small></summary>
      <div className="grid-3">
        <label className="field">
          <span>Bride's side</span>
          <input readOnly value={bride} aria-label="Bride's side" />
          <small className="hint">Named guests marked as coming, plus people-only household counts for this function.</small>
        </label>
        <NumberField label="Groom's side" value={groom} onChange={setGroom} hint="Type this number. It is not taken from the list." />
        <label className="field">
          <span>Estimated guests</span>
          <input readOnly value={estimate} aria-label="Estimated guests" />
          <small className="hint">Bride's side plus groom's side</small>
        </label>
      </div>
    </details>
  )
}
