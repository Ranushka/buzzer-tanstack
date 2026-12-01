import { createFileRoute } from '@tanstack/react-router'
import { makeToken, pinOk } from '../server/auth'

export const Route = createFileRoute('/api/host/login')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { pin } = (await request.json()) as { pin?: string }
        if (!pinOk(pin)) return Response.json({ error: 'Wrong PIN' }, { status: 401 })
        const secure = request.headers.get('x-forwarded-proto') === 'https' ? '; Secure' : ''
        return new Response('{"ok":true}', {
          headers: {
            'Content-Type': 'application/json',
            'Set-Cookie': `staff=${makeToken()}; Path=/; HttpOnly; SameSite=Lax; Max-Age=43200${secure}`,
          },
        })
      },
    },
  },
})
