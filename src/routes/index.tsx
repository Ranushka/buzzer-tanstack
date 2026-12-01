import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'

export const Route = createFileRoute('/')({ component: Join })

function Join() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [size, setSize] = useState(2)
  const [phone, setPhone] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    // Already in line? Go back to the ticket.
    try {
      const id = localStorage.getItem('ticket')
      if (id)
        fetch(`/api/ticket/${id}`)
          .then((r) => (r.ok ? r.json() : null))
          .then((t) => t && ['waiting', 'called'].includes(t.status) && navigate({ to: '/t/$id', params: { id }, replace: true }))
    } catch {}
  }, [navigate])

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setErr('')
    const r = await fetch('/api/join', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, size, phone }),
    })
    const d = await r.json()
    if (!r.ok) {
      setErr(d.error)
      setBusy(false)
      return
    }
    try {
      localStorage.setItem('ticket', d.id)
    } catch {}
    navigate({ to: '/t/$id', params: { id: d.id } })
  }

  return (
    <main>
      <h1>Get in line for a table</h1>
      <p className="muted">We buzz this phone when your table is ready.</p>
      <form onSubmit={submit}>
        <label htmlFor="name">Your name</label>
        <input id="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" required />
        <label>How many of you?</label>
        <div className="sizes">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <button type="button" key={n} className={size === n ? 'on' : ''} onClick={() => setSize(n)}>
              {n === 8 ? '8+' : n}
            </button>
          ))}
        </div>
        <label htmlFor="phone">Phone number (optional)</label>
        <input id="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" />
        {err && <div className="err">{err}</div>}
        <button className="big" disabled={busy}>Join the line</button>
      </form>
    </main>
  )
}
