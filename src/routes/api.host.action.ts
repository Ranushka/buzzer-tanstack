import { createFileRoute } from '@tanstack/react-router'
import { isStaff, unauthorized } from '../server/auth'
import { hostAction } from '../server/db'

export const Route = createFileRoute('/api/host/action')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!isStaff(request)) return unauthorized()
        const { id, action } = (await request.json()) as { id: string; action: string }
        return Response.json({ ok: hostAction(String(id), String(action)) })
      },
    },
  },
})
