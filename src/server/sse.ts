import { onChange } from './db'

// Build an SSE Response. `snapshot()` returns the data to push on every change.
export function sseResponse(request: Request, snapshot: () => unknown) {
  const enc = new TextEncoder()
  let off: (() => void) | undefined
  let beat: ReturnType<typeof setInterval> | undefined
  const stop = () => {
    off?.()
    if (beat) clearInterval(beat)
  }
  const stream = new ReadableStream({
    start(ctrl) {
      const send = () => {
        try {
          ctrl.enqueue(enc.encode(`data: ${JSON.stringify(snapshot())}\n\n`))
        } catch {
          stop()
        }
      }
      send()
      off = onChange(send)
      beat = setInterval(() => {
        try {
          ctrl.enqueue(enc.encode(': ping\n\n'))
        } catch {
          stop()
        }
      }, 15000)
      request.signal.addEventListener('abort', () => {
        stop()
        try {
          ctrl.close()
        } catch {}
      })
    },
    cancel: stop,
  })
  return new Response(stream, {
    headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive' },
  })
}
