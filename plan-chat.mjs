import { execFile } from 'node:child_process'
import { readPlan } from './plan-store.mjs'

const MAX_MESSAGES = 8
const MAX_CHARS = 2000
const MAX_BODY = 64_000

const projectId = process.env.GOOGLE_CLOUD_PROJECT || 'amit-personal-509807'
const location = process.env.GEMINI_LOCATION || 'global'
const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash'

function chatError(message, status = 500) {
  const error = new Error(message)
  error.status = status
  return error
}

export function isChatRequest(url) {
  const path = (url || '').split('?')[0]
  return path === '/api/chat'
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > MAX_BODY) {
        reject(chatError('That question is too large.', 413))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

function cleanMessages(input) {
  if (!Array.isArray(input) || input.length === 0) return null
  const out = []
  for (const item of input.slice(-MAX_MESSAGES)) {
    if (!item || (item.role !== 'user' && item.role !== 'assistant')) return null
    if (typeof item.text !== 'string') return null
    const text = item.text.trim()
    if (!text) return null
    out.push({ role: item.role, text: text.slice(0, MAX_CHARS) })
  }
  if (out[out.length - 1].role !== 'user') return null
  return out
}

async function metadataToken() {
  const res = await fetch('http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token', {
    headers: { 'Metadata-Flavor': 'Google' },
    signal: AbortSignal.timeout(2000),
  })
  if (!res.ok) throw chatError('Could not ask Gemini right now.')
  const json = await res.json()
  if (!json.access_token) throw chatError('Could not ask Gemini right now.')
  return json.access_token
}

function gcloudToken() {
  return new Promise((resolve, reject) => {
    execFile('gcloud', ['auth', 'print-access-token'], { timeout: 15000 }, (error, stdout) => {
      const token = String(stdout || '').trim()
      if (error || !token) reject(chatError('Could not ask Gemini right now.'))
      else resolve(token)
    })
  })
}

async function accessToken() {
  if (process.env.K_SERVICE) return metadataToken()
  return gcloudToken()
}

function replyText(payload) {
  const parts = payload?.candidates?.[0]?.content?.parts
  if (!Array.isArray(parts)) return ''
  return parts
    .filter((part) => part && typeof part.text === 'string' && part.thought !== true)
    .map((part) => part.text)
    .join('')
    .trim()
}

function endpoint(selected) {
  const host = location === 'global' ? 'https://aiplatform.googleapis.com' : `https://${location}-aiplatform.googleapis.com`
  return `${host}/v1/projects/${encodeURIComponent(projectId)}/locations/${encodeURIComponent(location)}/publishers/google/models/${encodeURIComponent(selected)}:generateContent`
}

async function askGemini(messages, plan) {
  const token = await accessToken()
  const instructions = [
    'You answer questions about Aditi and Shivesh’s wedding.',
    'Use only the saved planner JSON below. It was loaded from the shared plan for this question.',
    'Answer about functions, dates, venues, guests, food, rooms, clothes, rituals, and any other field in that JSON.',
    'If the JSON does not contain the fact, say that the saved plan does not say.',
    'Do not invent names, dates, venues, counts, menus, or rituals.',
    'Keep Hindi text as it is written in the plan.',
    'The function id lava is named Lava bhujai & Kumram. It is one function on 21 February 2027, not a separate Kumram function.',
    'Group size is named members plus the larger of householdSize or highest attendance for each unnamed household. Flag missing counts. Daily guests are the union of named attendees and guests present including departure day, plus each unnamed household maximum for that day and groom side for that day, at least the largest event count. Never add overlapping functions. Plan through 25 February 2027. Use the same headcount per home meal unless headcountSource overrides it. All present on 23 February eat, including those with accommodation set to No. Recalculate from travel dates if attendance changes. Round food portions and linen up with 10% extra. Divide buffered home diners by tent.diningBatches (default 4), round up for chairs, then divide by seatsPerTable (default 6) and round up for tables. Children need their own beds. Count crew separately from invited guests. Add their meals through departure and overnight beds until the night before departure, before applying buffers. A workRoomId reserves that room through departure. Actuals require arrived. Beds exclude departure night and accommodationRequired false. A spaceUses reservation blocks that room on its inclusive dates. Count affected assignments as needing a move. Do not invent assignments.',
    'Answer in the language of the question, in a few plain sentences, without markdown.',
    '',
    'Saved plan:',
    JSON.stringify(plan),
  ].join('\n')
  const request = {
    method: 'POST',
    signal: AbortSignal.timeout(25000),
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: instructions }] },
      contents: messages.map((message) => ({
        role: message.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: message.text }],
      })),
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 1024,

      },
    }),
  }
  let res = await fetch(endpoint(model),request)
  if (res.status === 404 && !process.env.GEMINI_MODEL) {
    res = await fetch(endpoint('gemini-3.5-flash'),request)
  }
  if (!res.ok) {
    const info = await res.json().catch(()=>null)
    const reason = info?.error?.details?.find(item => item.reason)?.reason
    const known = ['SERVICE_DISABLED','BILLING_DISABLED','IAM_PERMISSION_DENIED','ACCESS_TOKEN_SCOPE_INSUFFICIENT']
    const issue = known.includes(reason) ? reason : ({
      400:'REQUEST_REJECTED',401:'AUTHENTICATION',403:'ACCESS_DENIED',404:'MODEL_UNAVAILABLE',429:'QUOTA'
    })[res.status] || 'PROVIDER_UNAVAILABLE'
    console.error('Vertex AI request failed', res.status, issue)
    throw Object.assign(chatError('Could not ask Gemini right now.',503), {issue})
  }
  const reply = replyText(await res.json())
  if (!reply) throw chatError('Could not ask Gemini right now.')
  return reply
}

function send(res, status, body) {
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.end(JSON.stringify(body))
}

export async function handleChat(req, res, answer) {
  try {
    if (req.method !== 'POST') {
      res.statusCode = 405
      res.setHeader('allow', 'POST')
      res.setHeader('cache-control', 'no-store')
      res.end()
      return
    }
    let body
    try {
      body = JSON.parse(await readBody(req))
    } catch (error) {
      if (error && error.status) throw error
      throw chatError('Send a question about the wedding.', 400)
    }
    const messages = cleanMessages(body?.messages)
    if (!messages) throw chatError('Send a question about the wedding.', 400)
    const {plan} = await readPlan()
    const reply = answer?.(messages.at(-1).text,plan) || await askGemini(messages, plan)
    send(res, 200, { reply })
  } catch (error) {
    if (res.headersSent || res.writableEnded) return
    const status = error && error.status ? error.status : 500
    send(res, status, { issue:error?.issue, error: status === 400 || status === 413 ? error.message : 'Could not ask Gemini right now.' })
  }
}
