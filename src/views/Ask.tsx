import { useEffect, useRef, useState, type FormEvent } from 'react'

import { usePlanner, invitationView } from '../store'
import { planAnswer } from '../answers'

interface Turn {
  role: 'user' | 'assistant'
  text: string
}

export function AskWidget() {
  const { data } = usePlanner()
  const [open, setOpen] = useState(false)
  const [turns, setTurns] = useState<Turn[]>([])
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const logRef = useRef<HTMLDivElement>(null)
  const requestId = useRef(0)

  useEffect(() => {
    try {
      sessionStorage.removeItem('aditi-shivesh-ask-v1')
    } catch {
      // Nothing is read back from storage.
    }
  }, [])

  useEffect(() => {
    const log = logRef.current
    if (log) log.scrollTop = log.scrollHeight
  }, [turns, busy, open, failed])

  function closePanel() {
    requestId.current += 1
    setOpen(false)
    setTurns([])
    setDraft('')
    setBusy(false)
    setFailed(false)
  }

  async function ask(event: FormEvent) {
    event.preventDefault()
    const text = draft.trim()
    if (!text || busy) return
    const id = ++requestId.current
    const messages = [...turns, { role: 'user' as const, text }]
    setTurns(messages)
    setDraft('')
    setBusy(true)
    setFailed(false)
    try {
      const direct = planAnswer(text,data)
      if (direct) {
        setTurns([...messages,{role:'assistant',text:direct}])
        return
      }
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ messages: messages.slice(-8) }),
        cache: 'no-store',
      })
      const body = (await res.json()) as { reply?: string }
      if (id !== requestId.current) return
      if (!res.ok || !body.reply) throw new Error('chat')
      setTurns([...messages, { role: 'assistant', text: body.reply }])
    } catch {
      if (id !== requestId.current) return
      setFailed(true)
    } finally {
      if (id === requestId.current) setBusy(false)
    }
  }

  return (
    <div className="ask-dock">
      {open ? (
        <section className="ask-panel" role="dialog" aria-label="Ask AI">
          <div className="ask-panel-bar">
            <h2>Ask AI</h2>
            <button type="button" className="btn ghost tiny" onClick={closePanel}>
              Close
            </button>
          </div>
          <p className="note">Answers come from the saved plan. Follow-up questions keep this conversation until you close the panel.</p>
          <div className="chat-log" ref={logRef}>
            {turns.length === 0 ? <p className="note">Ask when Shubh Vivah is, who is coming, or what is on the menu.</p> : null}
            {turns.map((turn, index) => (
              <p key={`${turn.role}-${index}`} className={`chat-bubble ${turn.role}`}>
                {turn.text}
                {turn.role==='assistant' && turn.text.startsWith('Open Download app') && <a className="download-app" href={invitationView ? './' : '/install/app/'}>Download app</a>}
              </p>
            ))}
            {busy ? <p className="note">Looking at the saved plan…</p> : null}
            {failed ? <p className="note">AI is unavailable right now. You can still ask “How many guests are coming?” or “How do I install the app?”</p> : null}
          </div>
          <form className="chat-form" onSubmit={ask}>
            <label className="field">
              <span>Question</span>
              <textarea value={draft} onChange={(event) => setDraft(event.target.value)} rows={3} />
            </label>
            <button type="submit" className="btn" disabled={busy || !draft.trim()}>
              Ask
            </button>
          </form>
        </section>
      ) : null}
      <button type="button" className="btn ask-launch" aria-expanded={open} onClick={() => (open ? closePanel() : setOpen(true))}>
        Ask AI
      </button>
    </div>
  )
}
