import { coordinator } from './coordinator.mjs'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const OBJECT = 'plan.json'
const MAX_BYTES = 8_000_000

let tokenCache = null

function bucketName() {
  return process.env.PLAN_BUCKET || ''
}

function filePath() {
  return process.env.PLAN_FILE || new URL('./data/plan.json', import.meta.url)
}

function empty() {
  return { saved: false, updatedAt: null, plan: null }
}

function storeError(message, status = 500) {
  const error = new Error(message)
  error.status = status
  return error
}

function assertPlan(plan) {
  if (!plan || typeof plan !== 'object' || Array.isArray(plan)) throw storeError('That file is not a wedding planner.', 400)
  if (!Array.isArray(plan.people) || !Array.isArray(plan.functions)) throw storeError('That file is not a wedding planner.', 400)
}

function unwrap(body) {
  if (body && typeof body === 'object' && body.plan && typeof body.plan === 'object') {
    assertPlan(body.plan)
    return { saved: true, updatedAt: typeof body.updatedAt === 'string' ? body.updatedAt : null, plan: body.plan }
  }
  assertPlan(body)
  return { saved: true, updatedAt: null, plan: body }
}

async function accessToken() {
  const now = Date.now()
  if (tokenCache && tokenCache.expiresAt > now + 60_000) return tokenCache.token
  const res = await fetch('http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token', {
    headers: { 'Metadata-Flavor': 'Google' },
  })
  if (!res.ok) throw storeError('Could not open the plan store')
  const json = await res.json()
  if (!json.access_token) throw storeError('Could not open the plan store')
  const seconds = Number(json.expires_in) || 1800
  tokenCache = { token: json.access_token, expiresAt: now + seconds * 1000 }
  return json.access_token
}

async function readGcs() {
  const token = await accessToken()
  const url = `https://storage.googleapis.com/storage/v1/b/${encodeURIComponent(bucketName())}/o/${encodeURIComponent(OBJECT)}?alt=media`
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } })
  if (res.status === 404) return empty()
  if (!res.ok) throw storeError('Could not read the shared plan')
  return unwrap(await res.json())
}

async function writeGcs(plan) {
  const token = await accessToken()
  const updatedAt = new Date().toISOString()
  const url = `https://storage.googleapis.com/upload/storage/v1/b/${encodeURIComponent(bucketName())}/o?uploadType=media&name=${encodeURIComponent(OBJECT)}`
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json; charset=utf-8',
    },
    body: JSON.stringify({ updatedAt, plan }),
  })
  if (!res.ok) throw storeError('Could not save the shared plan')
  return { saved: true, updatedAt, plan }
}

async function readFileStore() {
  try {
    const raw = await readFile(filePath(), 'utf8')
    return unwrap(JSON.parse(raw))
  } catch (error) {
    if (error && error.code === 'ENOENT') return empty()
    if (error && error.status) throw error
    throw storeError('Could not read the shared plan')
  }
}

async function writeFileStore(plan) {
  const updatedAt = new Date().toISOString()
  const path = filePath()
  const target = typeof path === 'string' ? path : fileURLToPath(path)
  await mkdir(dirname(target), { recursive: true })
  const temp = `${target}.tmp`
  await writeFile(temp, JSON.stringify({ updatedAt, plan }))
  await rename(temp, target)
  return { saved: true, updatedAt, plan }
}

export async function readPlan() {
  if (bucketName()) return readGcs()
  if (process.env.NODE_ENV === 'production') throw storeError('Could not open the plan store')
  return readFileStore()
}

export async function writePlan(plan) {
  assertPlan(plan)
  if (bucketName()) return writeGcs(plan)
  if (process.env.NODE_ENV === 'production') throw storeError('Could not open the plan store')
  return writeFileStore(plan)
}

export function isPlanRequest(url) {
  const path = (url || '').split('?')[0]
  return path === '/api/plan'
}

function send(res, status, body) {
  const payload = JSON.stringify(body)
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.end(payload)
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > MAX_BYTES) {
        reject(storeError('The plan is too large.', 413))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

export async function handlePlan(req, res) {
  try {
    if (req.method === 'GET') {
      send(res, 200, await readPlan())
      return
    }
    if (req.method === 'PUT') {
      if (!await coordinator(req)) return send(res,403,{error:'Coordinator OTP required'})
      const raw = await readBody(req)
      let plan
      try {
        plan = JSON.parse(raw)
      } catch {
        throw storeError('That file is not a wedding planner.', 400)
      }
      send(res, 200, await writePlan(plan))
      return
    }
    res.statusCode = 405
    res.setHeader('allow', 'GET, PUT')
    res.setHeader('cache-control', 'no-store')
    res.end()
  } catch (error) {
    if (res.headersSent || res.writableEnded) return
    const status = error && error.status ? error.status : 500
    send(res, status, { error: status === 400 || status === 413 ? error.message : 'Could not use the shared plan' })
  }
}

// Keep access control out of plan exports, imports and browser-visible data.
export async function readCoordinators() {
  if (!bucketName()) throw storeError('Storage unavailable')
  const token = await accessToken()
  const res = await fetch('https://storage.googleapis.com/storage/v1/b/'+encodeURIComponent(bucketName())+'/o/coordinators.json?alt=media',
    {headers:{Authorization:'Bearer '+token}})
  if (res.status === 404) return {phones:[],generation:'0'}
  if (!res.ok) throw storeError('Storage unavailable')
  const phones = await res.json()
  const generation = res.headers.get('x-goog-generation')
  if (!generation || !Array.isArray(phones)) throw storeError('Invalid access list')
  return {phones,generation}
}

export async function saveCoordinators(phones,generation) {
  const token = await accessToken()
  const res = await fetch('https://storage.googleapis.com/upload/storage/v1/b/'+encodeURIComponent(bucketName())+
    '/o?uploadType=media&name=coordinators.json&ifGenerationMatch='+encodeURIComponent(generation), {
    method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(phones)
  })
  if (!res.ok) throw storeError('Storage unavailable')
}
