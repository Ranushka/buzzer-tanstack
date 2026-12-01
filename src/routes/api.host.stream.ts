import { createFileRoute } from '@tanstack/react-router'
import { isStaff } from '../server/auth'
import { hostLine } from '../server/db'
import { sseResponse } from '../server/sse'

export const Route = createFileRoute('/api/host/stream')({
  server: {
    handlers: {
      GET: ({ request }) => (isStaff(request) ? sseResponse(request, hostLine) : new Response('auth', { status: 401 })),
    },
  },
})
