import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { readPlan } from './plan-store.mjs'

const guestHash = 'e952ac260eb4dffb8b82a8ad1595f8891fdbdb4475c19b3b22ad8a34c685aa4b'
const resources = new Map([
  ['planner', ['dist/index.html','text/html; charset=utf-8']],
  ['', ['guest.html', 'text/html; charset=utf-8']],
  ['manifest.webmanifest', ['guest.webmanifest','application/manifest+json']],
  ['worker.js',['guest-worker.js','text/javascript; charset=utf-8']],
])

const locations = {
  'Kalibari Temple': 'Dwarka Kalibari, Road No. 201, Sector 12 Dwarka, New Delhi 110078',
  'Mallik Niwas': "Mishra's, 81, Gali No. 4, near Silver Lining Old Age Home, Block X, New Roshanpura, Najafgarh, Delhi 110043",
}

export function invitation(plan) {
  const functions = plan.functions.map(f => {
    const name = f.venue.split(',')[0].trim().replace(/^Mallik Nivas$/i,'Mallik Niwas')
    const pin = plan.venuePins?.[name]
    const query = locations[name] || f.venue.split('. Landmark:')[0]
    const map = /^https:\/\/(maps\.app\.goo\.gl\/|maps\.google\.com\/|(?:www\.)?google\.com\/maps\/)/i.test(pin)
      ? pin : query ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(query) : ''
    return { id: f.id, name: f.nameEnglish, date: f.date, time: f.time, venue: name, map,
      dress: f.id === 'blue' ? plan.dressCode : '' }
  })
  return { bride: plan.couple.bride, groom: plan.couple.groom, functions }
}

export async function guestRoute(path, req, res) {
  const [,key,resource] = /^\/install\/(app|[a-f0-9]{40})\/([^/]*)$/.exec(path) || []
  res.setHeader('Cache-Control','private, no-store')
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('X-Robots-Tag','noindex, nofollow, noarchive')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'none'")
  if (!key || (key !== 'app' && createHash('sha256').update(key).digest('hex') !== guestHash) ||
      !['GET','HEAD'].includes(req.method) || !(resources.has(resource) || resource === 'schedule')) {
    res.writeHead(404, {'content-type':'text/plain; charset=utf-8'})
    return res.end('Please open the complete invitation link from the family.')
  }
  if (resource === 'schedule') {
    const { plan } = await readPlan()
    if (!plan) { res.writeHead(503); return res.end() }
    const body = JSON.stringify(invitation(plan))
    res.writeHead(200, {'content-type':'application/json'})
    return res.end(body)
  }
  const [filename, type] = resources.get(resource)
  const body = await readFile(new URL(filename, import.meta.url))
  res.writeHead(200, {'content-type':type})
  res.end(body)
}
