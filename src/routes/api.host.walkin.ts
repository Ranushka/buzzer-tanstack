import { createFileRoute } from '@tanstack/react-router'
import { isStaff, unauthorized } from '../server/auth'
import { join } from '../server/db'

export const Route = createFileRoute('/api/host/walkin')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!isStaff(request)) return unauthorized()
        try {
          return Response.json({ id: join(await request.json()) })
        } catch (e) {
          return Response.json({ error: (e as Error).message }, { status: 400 })
        }
      },
    },
  },
})
