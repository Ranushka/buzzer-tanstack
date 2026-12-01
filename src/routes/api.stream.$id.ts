import { createFileRoute } from '@tanstack/react-router'
import { guestView } from '../server/db'
import { sseResponse } from '../server/sse'

export const Route = createFileRoute('/api/stream/$id')({
  server: { handlers: { GET: ({ request, params }) => sseResponse(request, () => guestView(params.id)) } },
})
