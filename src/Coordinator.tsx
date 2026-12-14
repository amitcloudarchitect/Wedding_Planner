import { useEffect, useRef, useState } from 'react'
import type { ConfirmationResult, RecaptchaVerifier } from 'firebase/auth'
import { authorize, editHeaders } from './access'
import { usePlanner } from './store'
import { Sheet } from './ui'

interface Session { owner:boolean; phone:string; expires:number; phones?:string[] }
const endpoint = '/api/coordinators'
function normalize(value:string) {
  const phone = value.replace(/[\s()-]/g,'')
  return /^\d{10}$/.test(phone) ? '+91'+phone : phone
}

export function Coordinator() {
  const { saveError } = usePlanner()
  const [open,setOpen] = useState(false)
  const [session,setSession] = useState<Session>()
  const [phone,setPhone] = useState('')
  const [code,setCode] = useState('')
  const [busy,setBusy] = useState(false)
  const [message,setMessage] = useState('')
  const [confirmation,setConfirmation] = useState<ConfirmationResult>()
  const captcha = useRef<RecaptchaVerifier | null>(null)
  const pending = useRef(0)
  const [available,setAvailable] = useState<boolean>()
  useEffect(() => {
    fetch(endpoint,{cache:'no-store'}).then(r=>r.json()).then(c=>setAvailable(!!c.apiKey)).catch(()=>setAvailable(false))
    function prompt() {
      setSession(undefined)
      setOpen(true)
      setMessage('No change was saved. Verify your number, then repeat the edit.')
    }
    window.addEventListener('planner-login',prompt)
    return () => window.removeEventListener('planner-login',prompt)
  },[])
  function clear() {
    pending.current++
    captcha.current?.clear()
    captcha.current = null
    setPhone(''); setCode(''); setConfirmation(undefined); setBusy(false); setMessage('')
  }
  function signOut() {
    authorize('',0)
    setSession(undefined)
    clear()
    setOpen(false)
  }
  useEffect(() => {
    if (!session) return
    const timer = window.setTimeout(signOut,Math.max(0,session.expires-Date.now()))
    return () => clearTimeout(timer)
  },[session])

  async function run(task: (id:number)=>Promise<void>) {
    const id = ++pending.current
    setBusy(true)
    setMessage('')
    try { await task(id) }
    catch (error) {
      if (id !== pending.current) return
      const reason = (error as {code?:string}).code
      setMessage(reason === 'auth/invalid-verification-code' ? 'Incorrect code. Try again.' :
        reason === 'auth/too-many-requests' ? 'Too many requests. Please wait before trying again.' :
        reason === 'auth/code-expired' ? 'Code expired. Request another code.' :
        reason ? 'Phone verification failed. Check the number and SMS setup.' : (error as Error).message)
    } finally { if (pending.current === id) setBusy(false) }
  }

  async function send(id:number) {
    const number = normalize(phone)
    if (!/^\+[1-9]\d{7,14}$/.test(number)) throw Error('Enter a 10-digit Indian number or include the country code.')
    const config = await (await fetch(endpoint,{cache:'no-store'})).json()
    if (!config.apiKey) throw Error('SMS sign-in has not been configured yet.')
    const [app,fb] = await Promise.all([import('firebase/app'),import('firebase/auth')])
    if (pending.current !== id) return
    const client = app.getApps().length ? app.getApp() : app.initializeApp({...config,authDomain:config.projectId+'.firebaseapp.com'})
    const auth = fb.getAuth(client)
    await fb.setPersistence(auth,fb.inMemoryPersistence)
    if (pending.current !== id) return
    captcha.current?.clear()
    captcha.current = new fb.RecaptchaVerifier(auth,'sms-captcha',{size:'invisible'})
    const result = await fb.signInWithPhoneNumber(auth,number,captcha.current)
    if (pending.current === id) setConfirmation(result)
  }

  async function verify(id:number) {
    if (!confirmation) return
    const result = await confirmation.confirm(code.trim())
    let token
    try { token = await result.user.getIdToken() }
    finally { const fb = await import('firebase/auth'); await fb.signOut(fb.getAuth()) }
    if (pending.current !== id) return
    const res = await fetch(endpoint,{headers:{Authorization:'Bearer '+token},cache:'no-store'})
    if (!res.ok) {
      setConfirmation(undefined); setCode('')
      throw Error('This number could not be verified as a coordinator. Contact the owner.')
    }
    const info:Session = await res.json()
    if (pending.current !== id) return
    authorize(token,info.expires)
    setSession(info)
    clear()
    setOpen(false)
  }

  async function manage(number:string,method:string,id:number) {
    const res = await fetch(endpoint,{method,headers:{...editHeaders(),'Content-Type':'application/json'},body:JSON.stringify({phone:normalize(number)})})
    const info = await res.json()
    if (!res.ok) throw Error(info.error || 'Could not update coordinators.')
    if (pending.current === id) {
      setSession(info); setPhone(''); setMessage(method === 'POST' ? 'Coordinator added.' : 'Coordinator removed.')
    }
  }

  return <>
    <div className="access-bar">
      <span>{session ? 'Editing · '+session.phone.slice(-4) : 'View only'}</span>
      <button className="btn ghost tiny" onClick={()=>setOpen(true)}>{session?.owner ? 'Manage coordinators' : session ? 'Sign out' : 'Coordinator sign-in'}</button>
    </div>
    {session && saveError && <p role="alert">Changes may be unsaved. Check your connection and coordinator access before leaving.</p>}
    {open && <Sheet title={session?.owner ? 'Manage coordinators' : 'Coordinator access'} onClose={()=>{clear();setOpen(false)}}>
      {session ? <>
        <p>Editing until {new Date(session.expires).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})} or until you reload this page.</p>
        {session.owner && <>
          <p>Owner · {session.phone}</p>
          {session.phones?.map(n=><div className="access-bar" key={n}>{n}
            <button className="btn tiny ghost" disabled={busy} onClick={()=>{if(confirm('Remove editing access for '+n+'?')) void run(id=>manage(n,'DELETE',id))}}>Remove</button></div>)}
          <label className="field">Coordinator mobile number<input type="tel" value={phone} onChange={e=>setPhone(e.target.value)}/></label>
          <button className="btn" disabled={!phone || busy} onClick={()=>void run(id=>manage(phone,'POST',id))}>Add coordinator</button>
        </>}
        <button className="btn ghost" onClick={signOut}>Sign out</button>
      </> : available === false ? <p>SMS sign-in is not set up yet. The planner is read-only until the owner connects Firebase Phone Authentication.</p> : <>
        <p>Only approved coordinators can save changes. Verification allows editing for up to one hour in this tab.</p>
        <label className="field">Mobile number<input type="tel" autoComplete="tel" placeholder="10 digits or +country code" value={phone} disabled={busy || !!confirmation} onChange={e=>setPhone(e.target.value)}/></label>
        <div id="sms-captcha" />
        {!confirmation ? <>
          <p className="hint">Google processes your number for verification and abuse prevention. SMS rates may apply.</p>
          <button className="btn" disabled={busy || !phone} onClick={()=>void run(send)}>{busy?'Sending…':'Send OTP'}</button>
        </> : <>
          <label className="field">SMS code<input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={e=>setCode(e.target.value)}/></label>
          <button className="btn" disabled={busy || code.length!==6} onClick={()=>void run(verify)}>Verify OTP</button>
          <button className="btn ghost" disabled={busy} onClick={clear}>Start over</button>
        </>}
      </>}
      {message && <p role="status">{message}</p>}
    </Sheet>}
  </>
}
