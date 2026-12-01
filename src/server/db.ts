import { DatabaseSync } from 'node:sqlite'
import { EventEmitter } from 'node:events'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'

type Ticket = {
  id: string
  number: number
  name: string
  size: number
  phone: string
  status: 'waiting' | 'called' | 'seated' | 'no_show' | 'left'
  omw: number
  created_at: number
  called_at: number | null
  seated_at: number | null
}

const g = globalThis as unknown as { __buzzer?: { db: DatabaseSync; bus: EventEmitter } }
if (!g.__buzzer) {
  const dir = process.env.DATA_DIR || './data'
  fs.mkdirSync(dir, { recursive: true })
  const db = new DatabaseSync(path.join(dir, 'buzzer.db'))
  db.exec('PRAGMA journal_mode = WAL')
  db.exec(`CREATE TABLE IF NOT EXISTS tickets (
    id TEXT PRIMARY KEY,
    number INTEGER NOT NULL,
    name TEXT NOT NULL,
    size INTEGER NOT NULL,
    phone TEXT,
    status TEXT NOT NULL DEFAULT 'waiting',
    omw INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    called_at INTEGER,
    seated_at INTEGER
  )`)
  const bus = new EventEmitter()
  bus.setMaxListeners(0)
  g.__buzzer = { db, bus }
}
const { db, bus } = g.__buzzer

export const CLAIM_MS = 5 * 60 * 1000
const ACTIVE = "('waiting','called')"

export const onChange = (fn: () => void) => {
  bus.on('change', fn)
  return () => {
    bus.off('change', fn)
  }
}
const emit = () => bus.emit('change')

export function join(input: { name?: unknown; size?: unknown; phone?: unknown }) {
  const name = String(input.name ?? '').trim().slice(0, 40)
  const size = Math.min(Math.max(parseInt(String(input.size), 10) || 0, 1), 20)
  const phone = String(input.phone ?? '').trim().slice(0, 25)
  if (!name) throw new Error('Name is required')
  const next = (db.prepare('SELECT COALESCE(MAX(number),0)+1 AS n FROM tickets').get() as { n: number }).n
  const id = crypto.randomBytes(12).toString('base64url')
  db.prepare('INSERT INTO tickets (id,number,name,size,phone,created_at) VALUES (?,?,?,?,?,?)').run(
    id, next, name, size, phone, Date.now(),
  )
  emit()
  return id
}

// Average minutes between the last seatings. Default 5.
function minutesPerParty() {
  const rows = db
    .prepare('SELECT seated_at FROM tickets WHERE seated_at IS NOT NULL ORDER BY seated_at DESC LIMIT 10')
    .all() as { seated_at: number }[]
  if (rows.length < 3) return 5
  const span = rows[0].seated_at - rows[rows.length - 1].seated_at
  const avg = span / (rows.length - 1) / 60000
  return Math.min(Math.max(avg, 2), 15)
}

export function guestView(id: string) {
  const t = db.prepare('SELECT * FROM tickets WHERE id=?').get(id) as Ticket | undefined
  if (!t) return null
  const view: Record<string, unknown> = {
    number: t.number, name: t.name, size: t.size, status: t.status, omw: !!t.omw,
  }
  if (t.status === 'waiting' || t.status === 'called') {
    const ahead = (
      db.prepare(`SELECT COUNT(*) AS c FROM tickets WHERE status IN ${ACTIVE} AND number < ?`).get(t.number) as { c: number }
    ).c
    view.position = ahead + 1
    view.estimateMinutes = Math.max(5, Math.round(((ahead + 1) * minutesPerParty()) / 5) * 5)
  }
  if (t.status === 'called' && t.called_at) view.claimEndsAt = t.called_at + CLAIM_MS
  return view
}

export function hostLine() {
  const line = db
    .prepare(
      `SELECT id,number,name,size,phone,status,omw,created_at,called_at FROM tickets WHERE status IN ${ACTIVE} ORDER BY number`,
    )
    .all()
  return { now: Date.now(), claimMs: CLAIM_MS, minutesPerParty: Math.round(minutesPerParty() * 10) / 10, line }
}

export function guestAction(id: string, action: string) {
  const t = db.prepare('SELECT status FROM tickets WHERE id=?').get(id) as { status: string } | undefined
  if (!t) return false
  if (action === 'leave' && (t.status === 'waiting' || t.status === 'called'))
    db.prepare("UPDATE tickets SET status='left' WHERE id=?").run(id)
  if (action === 'omw' && t.status === 'called') db.prepare('UPDATE tickets SET omw=1 WHERE id=?').run(id)
  emit()
  return true
}

export function hostAction(id: string, action: string) {
  const now = Date.now()
  if (action === 'notify')
    db.prepare("UPDATE tickets SET status='called', called_at=?, omw=0 WHERE id=? AND status IN ('waiting','called')").run(now, id)
  else if (action === 'seat')
    db.prepare("UPDATE tickets SET status='seated', seated_at=? WHERE id=? AND status IN ('waiting','called')").run(now, id)
  else if (action === 'noshow')
    db.prepare("UPDATE tickets SET status='no_show' WHERE id=? AND status IN ('waiting','called')").run(id)
  else if (action === 'undo')
    db.prepare("UPDATE tickets SET status='waiting', called_at=NULL, omw=0 WHERE id=? AND status='called'").run(id)
  else return false
  emit()
  return true
}
