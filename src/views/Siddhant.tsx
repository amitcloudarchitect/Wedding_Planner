import { usePlanner } from '../store'
import { NumberField, PageHeader, StatusList, StatusSelect } from '../ui'
import { FunctionEditor, PartNav } from './FunctionPage'

export function SiddhantPage({ part }: { part: 'overview' | 'prep' }) {
  const { data, update } = usePlanner()
  const plan = data.siddhant
  const sideSum = plan.brideSide != null && plan.groomSide != null ? plan.brideSide + plan.groomSide : null

  if (part === 'prep') {
    return (
      <>
        <PageHeader
          hindi="तैयारी"
          english="Siddhant · Preparation"
          lede="Stickers, the invitation, masala, and snacks. Every row can be added, edited, or removed."
        />
        <PartNav slug="siddhant" part="prep" />
        <section className="panel">
          <h2>Cards and stickers</h2>
          <div className="grid-3">
            <label className="field">
              <span>Sticker finalisation</span>
              <StatusSelect value={plan.stickerFinal} onChange={(stickerFinal) => update((draft) => (draft.siddhant.stickerFinal = stickerFinal))} />
            </label>
            <label className="field">
              <span>Sticker print</span>
              <StatusSelect value={plan.stickerPrint} onChange={(stickerPrint) => update((draft) => (draft.siddhant.stickerPrint = stickerPrint))} />
            </label>
            <label className="field">
              <span>Invitation</span>
              <StatusSelect value={plan.invitation} onChange={(invitation) => update((draft) => (draft.siddhant.invitation = invitation))} />
            </label>
          </div>
        </section>
        <section className="panel">
          <h2 lang="hi">मसाला</h2>
          <StatusList noun="masala items" items={plan.masala} onChange={(masala) => update((draft) => (draft.siddhant.masala = masala))} />
        </section>
        <section className="panel">
          <h2>Snacks</h2>
          <p className="note">Samosa and kachori start at one each. Gulab jamun and kalakand have no quantity yet. The guest sheet had no other snacks.</p>
          <StatusList noun="snacks" items={plan.snacks} onChange={(snacks) => update((draft) => (draft.siddhant.snacks = snacks))} />
        </section>
      </>
    )
  }

  return (
    <>
      <PageHeader
        hindi="सिद्दान्त"
        english="Siddhant"
        lede="03 February 2027 at Kalibari Temple. The venue booking is done. The guest sheet counts 107 people at Siddhant, so that is the planning estimate. Bride's side and groom's side were not split on the sheet."
      />
      <PartNav slug="siddhant" part="overview" />
      <figure className="card-photo">
        <img src="/siddhant-card.jpg" alt="Siddhant card for Aditi and Shivesh, New Delhi" />
      </figure>
      <FunctionEditor id="siddhant" />
      <section className="panel">
        <h2>Guests</h2>
        <div className="grid-3">
          <NumberField
            label="Bride's side"
            value={plan.brideSide}
            onChange={(brideSide) => update((draft) => (draft.siddhant.brideSide = brideSide))}
          />
          <NumberField
            label="Groom's side"
            value={plan.groomSide}
            onChange={(groomSide) => update((draft) => (draft.siddhant.groomSide = groomSide))}
          />
          <NumberField
            label="Estimated guests"
            value={plan.estimatedGuests}
            onChange={(estimatedGuests) => update((draft) => (draft.siddhant.estimatedGuests = estimatedGuests))}
          />
        </div>
        {sideSum != null ? <p className="hint">The two sides add up to {sideSum}.</p> : null}
      </section>
    </>
  )
}
