const get = id => document.getElementById(id)
const standalone = matchMedia('(display-mode: standalone)')
let promptEvent
function installed() {
  get('install').hidden = true
  promptEvent = null
}
if (standalone.matches || navigator.standalone) installed()
window.addEventListener('appinstalled', installed)
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault()
  promptEvent = e
})
get('add').onclick = async () => {
  if (promptEvent) {
    const event = promptEvent
    promptEvent = null
    try {
      await event.prompt()
      if ((await event.userChoice).outcome === 'accepted') return installed()
    } catch { /* Fall back to the browser menu. */ }
  }
  get('help').hidden = !get('help').hidden
}
get('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(location.origin + location.pathname)
    get('copied').textContent = 'Link copied. Paste it into Chrome or Safari.'
  } catch {
    get('copied').textContent = 'Please copy the link from your browser’s address bar.'
  }
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./worker.js').catch(() => {})
const format = new Intl.DateTimeFormat('en-IN',{weekday:'long',day:'numeric',month:'long',year:'numeric'})
function date(value) {
  return value ? format.format(new Date(value+'T12:00:00')) : 'Date to be confirmed'
}
function node(tag, text) {
  const item = document.createElement(tag)
  item.textContent = text
  return item
}
async function load() {
  get('retry').hidden = true
  try {
    const res = await fetch('./schedule', { cache:'no-store',credentials:'omit' })
    if (!res.ok) throw Error()
    const {bride,groom,functions} = await res.json()
    get('couple').textContent = bride+' & '+groom
    const wedding = functions.find(f => f.id === 'shaadi')
    if (wedding) get('wedding').textContent = date(wedding.date)
    const rank = ['siddhant','haldi','mehendi','sangeet','lava','blue','shaadi']
    functions.sort((a,b) => (a.date||'z').localeCompare(b.date||'z') || rank.indexOf(a.id)-rank.indexOf(b.id))
    const list = document.createDocumentFragment()
    let last
    for (const f of functions) {
      if (last !== f.date) list.append(node('h3',date(f.date)))
      last = f.date
      const card = document.createElement('article')
      card.append(node('h4',f.name),node('span',f.time))
      if (f.dress) card.append(node('p','Dress code · '+f.dress))
      if (f.map) {
        const a = node('a',f.venue+' · Directions ↗')
        a.href = f.map
        a.target = '_blank'
        a.rel = 'noopener noreferrer'
        card.append(a)
      }
      list.append(card)
    }
    get('ceremony-prep').replaceChildren(...functions.filter(f=>rank.includes(f.id)).map(f=>{
      const link = node('a',f.name+' · Preparation')
      link.href = './planner#/'+(f.id === 'shaadi' ? 'vivah' : f.id)+'/prep'
      return link
    }))
    get('schedule').replaceChildren(list)
    get('status').hidden = true
  } catch {
    get('status').hidden = false
    get('status').textContent = 'Could not refresh the wedding schedule. Check your connection and invitation link.'
    get('retry').hidden = false
  }
}
get('retry').onclick = load
load()
window.addEventListener('pageshow', event => { if (event.persisted) load() })
document.addEventListener('visibilitychange', () => { if (!document.hidden) load() })
