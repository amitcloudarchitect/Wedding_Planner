import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'

// Keep panels mounted so searches, selections and partially filled forms survive navigation.
export function SectionLoop({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null)
  const [labels, setLabels] = useState<string[]>([])
  const [active, setActive] = useState(-1)
  function panels() {
    return Array.from(root.current!.querySelectorAll<HTMLDetailsElement>(':scope > details.home-fold'))
  }
  useLayoutEffect(() => {
    const list = panels()
    setLabels(list.map(el => el.querySelector('summary')?.firstChild?.textContent?.trim() || 'Section'))
    const update = () => setActive(list.findIndex(el => el.open))
    update()
    list.forEach(el => el.addEventListener('toggle', update))
    return () => list.forEach(el => el.removeEventListener('toggle', update))
  }, [])
  function show(index: number) {
    const list = panels()
    list.forEach((el,i) => { el.open = i === index })
    setActive(index)
    const target = list[Math.max(index,0)]
    target?.scrollIntoView({ block:'start', behavior:'instant' })
  }
  return <div ref={root} className="section-loop" onClick={event => {
    const summary = (event.target as Element).closest('summary')
    if (!summary) return
    const index = panels().findIndex(el => el === summary.parentElement)
    if (index < 0) return
    event.preventDefault()
    show(panels()[index].open ? -1 : index)
  }}>
    <nav className="loop-nav" aria-label="Checklist sections">
      <button type="button" aria-label="Previous section" onClick={() => show(active <= 0 ? labels.length-1 : active-1)}>←</button>
      <select aria-label="Choose section" value={active} onChange={e=>show(Number(e.target.value))}>
        <option value={-1}>{active < 0 ? 'Choose a section' : 'Collapse all'}</option>
        {labels.map((label,i)=><option key={i} value={i}>{i+1}. {label}</option>)}
      </select>
      <button type="button" aria-label="Next section" onClick={() => show((active+1)%labels.length)}>→</button>
    </nav>
    {children}
  </div>
}
