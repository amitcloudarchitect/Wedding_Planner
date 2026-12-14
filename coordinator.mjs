import { createRemoteJWKSet, jwtVerify } from 'jose'
import { readCoordinators, saveCoordinators } from './plan-store.mjs'

const keys = createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'))
export const projectId = 'amit-personal-509807'
const owner = process.env.PLANNER_OWNER_PHONE || ''
const apiKey = process.env.FIREBASE_WEB_API_KEY || ''
const valid = phone => typeof phone === 'string' && /^\+[1-9]\d{7,14}$/.test(phone)
const configured = valid(owner) && Boolean(apiKey)

export async function verifyPhone(token, jwks = keys) {
  const {payload} = await jwtVerify(token, jwks, {
    algorithms:['RS256'], audience:projectId, issuer:'https://securetoken.google.com/'+projectId,
    requiredClaims:['iat','exp','sub','auth_time'], maxTokenAge:'1h'
  })
  const age = Date.now()/1000 - payload.auth_time
  if (!payload.sub || payload.sub.length > 128 || payload.firebase?.sign_in_provider !== 'phone' ||
      payload.firebase?.tenant || !valid(payload.phone_number) || typeof payload.auth_time !== 'number' ||
      age < -30 || age >= 3600) throw new Error('Verification required')
  return { phone:payload.phone_number, expires:Math.min(payload.exp,payload.auth_time+3600)*1000 }
}

export async function coordinator(req) {
  if (!configured) return null
  const token = /^Bearer ([^ ]+)$/.exec(req.headers.authorization || '')?.[1]
  if (!token) return null
  try {
    const info = await verifyPhone(token)
    if (info.phone === owner) return {...info, owner:true}
    const {phones} = await readCoordinators()
    return phones.includes(info.phone) ? {...info, owner:false} : null
  } catch { return null }
}

export async function handleAccess(req,res) {
  const send = (status, data) => {
    res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'private, no-store'})
    res.end(JSON.stringify(data))
  }
  try {
    if (req.method === 'GET' && !req.headers.authorization)
      return send(200,configured ? {projectId,apiKey} : {configured:false})
    const user = await coordinator(req)
    if (!user) return send(403,{error:'Verify an authorized mobile number.'})
    if (!user.owner) return req.method === 'GET' ? send(200,user) : send(403,{error:'Owner only'})
    const {phones,generation} = await readCoordinators()
    if (req.method === 'GET') return send(200,{...user,phones})
    if (!['POST','DELETE'].includes(req.method)) return send(405,{})
    let raw = ''
    for await (const part of req) {
      raw += part
      if (raw.length > 128) return send(400,{})
    }
    const phone = JSON.parse(raw).phone
    if (!valid(phone) || phone === owner) return send(400,{error:'Enter a different valid mobile number.'})
    const next = req.method === 'POST' ? [...new Set([...phones,phone])] : phones.filter(p => p !== phone)
    await saveCoordinators(next,generation)
    send(200,{...user,phones:next})
  } catch { send(503,{error:'Unable to load or save coordinators. Refresh and retry.'}) }
}
