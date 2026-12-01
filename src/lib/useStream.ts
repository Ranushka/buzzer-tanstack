import { useEffect, useState } from 'react'

// Live data over SSE. EventSource reconnects by itself after a dropped link.
export function useStream<T = any>(url: string) {
  const [data, setData] = useState<T | null>(null)
  const [live, setLive] = useState(false)
  useEffect(() => {
    const es = new EventSource(url)
    es.onmessage = (e) => {
      setLive(true)
      setData(JSON.parse(e.data))
    }
    es.onerror = () => setLive(false)
    // Guest only: a phone that slept may miss events, so poll as a fallback.
    const poll = url.startsWith('/api/stream/')
      ? setInterval(() => {
          fetch(url.replace('/api/stream/', '/api/ticket/'))
            .then((r) => (r.ok ? r.json() : null))
            .then((d) => d && setData(d))
            .catch(() => {})
        }, 10000)
      : null
    return () => {
      es.close()
      if (poll) clearInterval(poll)
    }
  }, [url])
  return { data, live }
}
