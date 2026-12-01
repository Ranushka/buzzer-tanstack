import { createFileRoute } from '@tanstack/react-router'
import { join } from '../server/db'

export const Route = createFileRoute('/api/join')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          return Response.json({ id: join(await request.json()) })
        } catch (e) {
          return Response.json({ error: (e as Error).message }, { status: 400 })
        }
      },
    },
  },
})
