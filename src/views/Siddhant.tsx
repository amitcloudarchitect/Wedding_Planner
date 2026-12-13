import { Booking, Ceremonies } from './Ceremonies'
import { usePlanner } from '../store'
import { PageHeader, StatusList, StatusSelect } from '../ui'
import { GuestEstimate } from './Estimate'
import { FunctionEditor, PartNav } from './FunctionPage'

export function SiddhantPage({ part }: { part: 'overview' | 'prep' }) {
  const { data, update } = usePlanner()
  const plan = data.siddhant
  const fn = data.functions.find((item) => item.id === 'siddhant')

  if (part === 'prep') {
    return (
      <>
        <PageHeader
          hindi="तैयारी"
          english="Siddhant · Preparation"
          lede="Stickers, the invitation, masala, and snacks. Every row can be added, edited, or removed."
        />
        {fn && <Booking fn={fn} />}
        <PartNav slug="siddhant" part="prep" />
        <FunctionEditor id="siddhant" />
        <GuestEstimate functionId="siddhant" />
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
      {fn && <Ceremonies selected={fn} />}
      <PartNav slug="siddhant" part="overview" />
      <details className="panel home-fold"><summary>Invitation card</summary><figure className="card-photo">
        <img src="/siddhant-card.jpg" alt="Siddhant card for Aditi and Shivesh, New Delhi" />
      </figure></details>
      <GuestEstimate functionId="siddhant" readOnly />
    </>
  )
}
