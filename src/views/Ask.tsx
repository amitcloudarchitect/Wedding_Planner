import { useEffect, useRef, useState, type FormEvent } from 'react'

interface Turn {
  role: 'user' | 'assistant'
  text: string
}

const MEMORY = 'aditi-shivesh-ask-v1'

function readMemory(): Turn[] {
  try {
    const raw = sessionStorage.getItem(MEMORY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as Turn[]
    if (!Array.isArray(parsed)) return []
    return parsed.filter((turn) => turn && (turn.role === 'user' || turn.role === 'assistant') && typeof turn.text === 'string' && turn.text.trim())
  } catch {
    return []
  }
}

export function AskWidget() {
  const [open, setOpen] = useState(false)
  const [turns, setTurns] = useState<Turn[]>(readMemory)
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const logRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    try {
      sessionStorage.setItem(MEMORY, JSON.stringify(turns))
    } catch {
      // The thread stays in this tab even if the browser refuses storage.
    }
  }, [turns])

  useEffect(() => {
    const log = logRef.current
    if (log) log.scrollTop = log.scrollHeight
  }, [turns, busy, open])

  async function ask(event: FormEvent) {
    event.preventDefault()
    const text = draft.trim()
    if (!text || busy) return
    const messages = [...turns, { role: 'user' as const, text }]
    setTurns(messages)
    setDraft('')
    setBusy(true)
    setFailed(false)
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ messages }),
        cache: 'no-store',
      })
      const body = (await res.json()) as { reply?: string }
      if (!res.ok || !body.reply) throw new Error('chat')
      setTurns([...messages, { role: 'assistant', text: body.reply }])
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="ask-dock">
      {open ? (
        <section className="ask-panel" role="dialog" aria-label="Ask AI">
          <div className="ask-panel-bar">
            <h2>Ask AI</h2>
            <button type="button" className="btn ghost tiny" onClick={() => setOpen(false)}>
              Close
            </button>
          </div>
          <p className="note">Answers come from the saved plan. Follow-up questions keep this conversation.</p>
          <div className="chat-log" ref={logRef}>
            {turns.length === 0 ? <p className="note">Ask when Shubh Vivah is, who is coming, or what is on the menu.</p> : null}
            {turns.map((turn, index) => (
              <p key={`${turn.role}-${index}`} className={`chat-bubble ${turn.role}`}>
                {turn.text}
              </p>
            ))}
            {busy ? <p className="note">Looking at the saved plan…</p> : null}
            {failed ? <p className="note">Could not get an answer just now.</p> : null}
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
      <button type="button" className="btn ask-launch" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        Ask AI
      </button>
    </div>
  )
}
