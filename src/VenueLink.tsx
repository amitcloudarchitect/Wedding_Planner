import { useState } from 'react'
import { shortVenue } from './format'
import { usePlanner } from './store'
import { Field, Sheet } from './ui'

const locations: Record<string, string> = {
  'Kalibari Temple': 'Dwarka Kalibari, Metro Station, Road No. 201, near Dwarka, Sector 12 Dwarka, Dwarka, New Delhi, Delhi, 110078',
  'Mallik Niwas': "Mishra's, 81, Gali No. 4, near Silver Lining Old Age Home, Block X, New Roshanpura, Najafgarh, Delhi, 110043",
}

function venueName(venue: string) {
  return shortVenue(venue).replace(/^mallik ni[wv]as$/i, 'Mallik Niwas')
}

function mapUrl(value: string) {
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' || url.username || url.password) return ''
    if (['maps.app.goo.gl', 'maps.google.com', 'maps.google.co.in'].includes(url.hostname) ||
      (['google.com', 'www.google.com', 'www.google.co.in', 'goo.gl'].includes(url.hostname) && url.pathname.startsWith('/maps'))) return url.href
  } catch { return '' }
  return ''
}

export function VenueLink({ venue, hero = false, full = false }: { venue: string; hero?: boolean; full?: boolean }) {
  const { data } = usePlanner()
  const name = venueName(venue)
  if (!name) return <>Venue open</>
  const address = data.functions.map((fn) => fn.venue)
    .find((value) => venueName(value) === name && value.includes(','))
  const query = locations[name] || (venue.includes(',') ? venue : address || name + ', New Delhi').split('. Landmark:')[0]
  const href = mapUrl(data.venuePins?.[name] ?? '') ||
    'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(query)
  return (
    <a className="venue-link" href={href} target="_blank" rel="noopener noreferrer" title={`Open ${name} in Google Maps`}>
      {hero ? `Venue - ${name}${name === 'The Golden Lotus' ? ', Dwarka' : ''}` : full ? venue : name}
    </a>
  )
}

export function VenuePins() {
  const { data, update } = usePlanner()
  const [draft, setDraft] = useState<Record<string, string> | null>(null)
  const names = [...new Set(data.functions.map((fn) => venueName(fn.venue)).filter(Boolean))]
  return <>
    <button className="btn ghost tiny" onClick={() => setDraft({ ...data.venuePins })}>Edit map links</button>
    {draft && <Sheet title="Venue locations" onClose={() => setDraft(null)}>
      <p className="hint">Paste a Google Maps share link for each venue. Leave it blank to search by the saved address or venue name.</p>
      {names.map((name) => (
        <Field key={name} label={name} value={draft[name] ?? ''} type="url"
          hint={draft[name] && !mapUrl(draft[name]) ? 'Enter a Google Maps link starting with https://.' : locations[name]}
          onChange={(value) => setDraft({ ...draft, [name]: value.trim() })} />
      ))}
      <button className="btn" disabled={names.some((name) => draft[name] && !mapUrl(draft[name]))}
        onClick={() => {
          update((plan) => { plan.venuePins = draft })
          setDraft(null)
        }}>Save</button>
    </Sheet>}
  </>
}
