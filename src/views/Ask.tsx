import { useState, type FormEvent } from 'react'
import { PageHeader } from '../ui'

interface Turn {
  role: 'user' | 'assistant'
  text: string
}

export function AskPage() {
  const [turns, setTurns] = useState<Turn[]>([])
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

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
    <>
      <PageHeader
        hindi="प्रश्न"
        english="Ask"
        lede="Ask about the wedding. Each answer is written by Gemini from the saved plan, including functions, dates, venues, guests, food, rooms, clothes, and rituals."
      />
      <section className="panel chat-panel" aria-live="polite">
        {turns.length === 0 ? <p className="note">Ask when Shubh Vivah is, who is coming, or what is on the menu.</p> : null}
        <div className="chat-log">
          {turns.map((turn, index) => (
            <p key={`${turn.role}-${index}`} className={`chat-bubble ${turn.role}`}>
              {turn.text}
            </p>
          ))}
        </div>
        {busy ? <p className="note">Looking at the saved plan…</p> : null}
        {failed ? <p className="note">Could not get an answer just now.</p> : null}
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
    </>
  )
}
