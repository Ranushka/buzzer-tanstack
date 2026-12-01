import { useEffect, useRef, useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import { useStream } from '../lib/useStream'

export const Route = createFileRoute('/t/$id')({ component: Ticket })

function beep() {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)()
    ;[0, 0.25, 0.5].forEach((t) => {
      const o = ctx.createOscillator()
      o.frequency.value = 880
      o.connect(ctx.destination)
      o.start(ctx.currentTime + t)
      o.stop(ctx.currentTime + t + 0.15)
    })
  } catch {}
}

const suffix = (n: number) => (n % 100 > 10 && n % 100 < 14 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'))
const pad = (n: number) => String(n).padStart(3, '0')

function Ticket() {
  const { id } = Route.useParams()
  const { data: t, live } = useStream(`/api/stream/${id}`)
  const [now, setNow] = useState(Date.now())
  const wasCalled = useRef(false)

  useEffect(() => {
    const i = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(i)
  }, [])
  useEffect(() => {
    if (t?.status === 'called' && !wasCalled.current) {
      wasCalled.current = true
      navigator.vibrate?.([300, 150, 300, 150, 600])
      beep()
    }
    if (t?.status !== 'called') wasCalled.current = false
  }, [t?.status])

  const act = (a: string) => fetch(`/api/ticket/${id}/${a}`, { method: 'POST' })
  const leave = async () => {
    await act('leave')
    try {
      localStorage.removeItem('ticket')
    } catch {}
  }

  if (!t) return <main><p>Loading your ticket…</p></main>

  if (t.status === 'called') {
    const left = Math.max(0, Math.ceil((t.claimEndsAt - now) / 1000))
    const mm = Math.floor(left / 60)
    const ss = String(left % 60).padStart(2, '0')
    return (
      <div className={`ready ${left === 0 ? 'expired' : ''}`}>
        <h1>{left === 0 ? 'Time is up' : 'Your table is ready.'}</h1>
        <p>
          <b>Come to the host stand.</b>
          <br />
          {t.name}, party of {t.size}, ticket {pad(t.number)}
        </p>
        <div className="clock">{mm}:{ss}</div>
        <div>left to claim it</div>
        {left > 0 && (
          <button onClick={() => act('omw')} disabled={t.omw}>
            {t.omw ? 'Host knows you are coming' : "I'm on my way"}
          </button>
        )}
      </div>
    )
  }
  if (t.status === 'seated') return <main><h1>Enjoy your meal, {t.name}!</h1><p>You are seated.</p></main>
  if (t.status === 'no_show')
    return (
      <main>
        <h1>We gave your table away</h1>
        <p>You did not come in time. Join the line again if you want.</p>
        <Link to="/">Join the line</Link>
      </main>
    )
  if (t.status === 'left') return <main><h1>You left the line</h1><Link to="/">Join again</Link></main>

  return (
    <main>
      <div className="ticket">
        <span className="no">No. {pad(t.number)}</span>
        <div>You're</div>
        <div className="pos">{t.position}<small>{suffix(t.position)}</small></div>
        <div>in line</div>
        <div className="pill">About {t.estimateMinutes} minutes</div>
        <p>
          {t.name}, party of {t.size}.
          <br />
          Keep this page open. We buzz this phone when your table is ready.
        </p>
        <p className="muted">{live ? 'Live. Your place moves the moment the line does.' : 'Reconnecting…'}</p>
      </div>
      <button className="ghost big" onClick={leave}>Leave the line</button>
    </main>
  )
}
