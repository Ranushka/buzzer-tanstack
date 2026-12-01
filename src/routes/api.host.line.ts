import { createFileRoute } from '@tanstack/react-router'
import { isStaff, unauthorized } from '../server/auth'
import { hostLine } from '../server/db'

export const Route = createFileRoute('/api/host/line')({
  server: { handlers: { GET: ({ request }) => (isStaff(request) ? Response.json(hostLine()) : unauthorized()) } },
})
