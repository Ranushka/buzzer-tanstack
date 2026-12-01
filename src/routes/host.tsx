import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { useStream } from '../lib/useStream'

export const Route = createFileRoute('/host')({ component: Host })

const json = { 'Content-Type': 'application/json' }
const pad = (n: number) => String(n).padStart(3, '0')

function Login({ onOk }: { onOk: () => void }) {
  const [pin, setPin] = useState('')
  const [err, setErr] = useState('')
  async function go(e: FormEvent) {
    e.preventDefault()
    const r = await fetch('/api/host/login', { method: 'POST', headers: json, body: JSON.stringify({ pin }) })
    if (r.ok) onOk()
    else setErr('Wrong PIN')
  }
  return (
    <main>
      <h1>Host stand</h1>
      <form onSubmit={go}>
        <label htmlFor="pin">Staff PIN</label>
        <input id="pin" type="password" inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value)} autoFocus />
        {err && <div className="err">{err}</div>}
        <button className="big">Sign in</button>
      </form>
    </main>
  )
}

function Line() {
  const { data, live } = useStream<any>('/api/host/stream')
  const [now, setNow] = useState(Date.now())
  const [wn, setWn] = useState('')
  const [ws, setWs] = useState(2)
  useEffect(() => {
    const i = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(i)
  }, [])
  const act = (id: string, action: string) =>
    fetch('/api/host/action', { method: 'POST', headers: json, body: JSON.stringify({ id, action }) })
  async function walkin(e: FormEvent) {
    e.preventDefault()
    if (!wn.trim()) return
    await fetch('/api/host/walkin', { method: 'POST', headers: json, body: JSON.stringify({ name: wn, size: ws }) })
    setWn('')
  }
  const line: any[] = data?.line || []
  const mins = (ts: number) => Math.max(0, Math.round((now - ts) / 60000))
  return (
    <div className="host">
      <div className="top">
        <h1>The line</h1>
        <div>
          <b>{line.length}</b> parties · ~{data?.minutesPerParty ?? 5} min per table ·{' '}
          <span className={live ? '' : 'err'}>{live ? 'Live' : 'Reconnecting…'}</span>
        </div>
      </div>
      <form className="walkin" onSubmit={walkin}>
        <input placeholder="Walk-in name" value={wn} onChange={(e) => setWn(e.target.value)} />
        <input className="n" type="number" min="1" max="20" value={ws} onChange={(e) => setWs(Number(e.target.value))} />
        <button>Add walk-in</button>
      </form>
      {line.length === 0 && <p className="muted">No one is waiting.</p>}
      {line.map((p) => {
        const left = p.status === 'called' ? Math.max(0, Math.ceil((p.called_at + data.claimMs - now) / 1000)) : 0
        return (
          <div key={p.id} className={`row ${p.status}`}>
            <b>{pad(p.number)}</b>
            <div>
              <b>{p.name}</b>
              <div className="muted">{p.phone || 'no phone'}{p.omw ? ' · on the way' : ''}</div>
            </div>
            <div>{p.size} guests</div>
            <div>{p.status === 'called' ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} left` : `${mins(p.created_at)} min`}</div>
            <div className="acts">
              {p.status === 'waiting' && <button onClick={() => act(p.id, 'notify')}>Notify</button>}
              {p.status === 'called' && <button className="ghost" onClick={() => act(p.id, 'undo')}>Undo</button>}
              <button className="seat" onClick={() => act(p.id, 'seat')}>Seated</button>
              <button className="no" onClick={() => act(p.id, 'noshow')}>No-show</button>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function Host() {
  const [authed, setAuthed] = useState<boolean | null>(null)
  useEffect(() => {
    fetch('/api/host/line').then((r) => setAuthed(r.ok))
  }, [])
  if (authed === null) return null
  return authed ? <Line /> : <Login onOk={() => setAuthed(true)} />
}
