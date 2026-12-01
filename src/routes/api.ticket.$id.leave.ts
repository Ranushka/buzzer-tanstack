import { createFileRoute } from '@tanstack/react-router'
import { guestAction } from '../server/db'

export const Route = createFileRoute('/api/ticket/$id/leave')({
  server: { handlers: { POST: ({ params }) => Response.json({ ok: guestAction(params.id, 'leave') }) } },
})
