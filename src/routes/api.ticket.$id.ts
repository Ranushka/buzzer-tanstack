import { createFileRoute } from '@tanstack/react-router'
import { guestView } from '../server/db'

export const Route = createFileRoute('/api/ticket/$id')({
  server: {
    handlers: {
      GET: ({ params }) => {
        const v = guestView(params.id)
        return v ? Response.json(v) : Response.json({ error: 'not found' }, { status: 404 })
      },
    },
  },
})
