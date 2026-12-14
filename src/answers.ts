import { dailyPlan, plannedHeadcount, presentGuests, planningDates } from './derive'
import { formatDate } from './format'
import type { PlannerData } from './types'

export function planAnswer(text: string, data: PlannerData) {
  const q = text.toLowerCase()
  if (/\b(install|download)\b/.test(q) && /\b(app|application|phone|android|iphone|it)\b/.test(q)) {
    return 'Open Download app, then tap Install wedding app. On Android, use Chrome. On iPhone, open in Safari and choose Share → Add to Home Screen.'
  }
  if (!data?.functions?.length) return
  const day = planningDates(data).find(date => {
    const n = Number(date.slice(-2))
    return q.includes(date) || new RegExp('\\b0?'+n+'(?:st|nd|rd|th)?\\s*feb(?:ruary)?\\b|\\bfeb(?:ruary)?\\s*0?'+n+'\\b').test(q)
  })
  const event = data.functions.find(f => (f.nameEnglish && q.includes(f.nameEnglish.toLowerCase())) ||
    (f.id==='shaadi' && /\b(vivah|shaadi|wedding day)\b/.test(q)) ||
    (f.id==='lava' && /\b(lava|kumram)\b/.test(q)))
  if (/dress code|what (should|do|can) .*wear|what colou?r/.test(q) && event?.id === 'blue')
    return data.dressCode ? 'Blue Day · '+data.dressCode : 'No dress code is saved for Blue Day.'
  if (day && /how many|count|needed|required/.test(q) && /chairs?|tables?|portions?|pillows?|blankets?|sheets?/.test(q)) {
    const d = dailyPlan(data,day)
    return formatDate(day)+' · '+d.diners+' home diners, '+d.portions+' portions per meal, '+d.seats+' chairs and '+d.tables+' tables for '+d.batches+' batches. Allow '+d.linen+' each of sheets, pillows and blankets.'
  }
  if (day && /functions?|schedule|events?/.test(q) && !/guest|people/.test(q)) {
    const events = data.functions.filter(f=>f.date===day)
    return events.length ? events.map(f=>[f.nameEnglish,f.time,f.venue].filter(Boolean).join(' · ')).join('\n') : 'No wedding functions are listed for '+formatDate(day)+'.'
  }
  const guests = /\b(guests?|people|persons?|attendees|headcount)\b/.test(q) && /how many|count|total|number|expected|coming/.test(q)
  if (/\b(room[s]?|accommodation|beds?|staying|overnight)\b/.test(q)) {
    if (!/how many|count|pending|left|total/.test(q) || /\b(rooms? available|free rooms?|empty rooms?|how many rooms?)\b/.test(q)) return
    if (day) {
      const d = dailyPlan(data,day)
      return formatDate(day)+' overnight, including helpers — '+d.beds+' beds needed, '+d.assigned+' covered, '+(d.beds-d.assigned)+' pending.'
    }
    if (event) return
    const need = presentGuests(data).filter(g=>g.accommodationRequired)
    const assigned = need.filter(g=>g.room && !g.conflict).length
    return need.length+' wedding guests need accommodation. '+assigned+' covered and '+(need.length-assigned)+' still need a room or a move. Helpers are tracked separately.'
  }
  if (guests && !/\b(group|family|men|women|boys|girls|children|arrived|side|from|invited)\b/.test(q)) {
    if (day && !event) return formatDate(day)+' · '+dailyPlan(data,day).total+' guests expected across the day. Helpers are counted separately.'
    if (!event && /\d/.test(q)) return
    const line = (f: typeof data.functions[number]) => f.nameEnglish+' · '+plannedHeadcount(f,data.people,data)+' guests'
    if (event) return line(event)
    const wedding = data.functions.find(f=>f.id==='shaadi')
    return [wedding ? line(wedding)+' expected.' : '', 'Guests can attend more than one function, so these estimates overlap.',
      ...data.functions.filter(f=>f!==wedding).map(line)].filter(Boolean).join('\n')
  }
  if (event && /\b(when|where|venue|time|date)\b/.test(q)) return [event.nameEnglish,formatDate(event.date),event.time,event.venue].filter(Boolean).join(' · ')
}
