export type State = 'checking' | 'ready' | 'offline' | 'unavailable' | 'unknown'

export async function probe(path: 'live' | 'ready'): Promise<State> {
  try {
    const response = await fetch('/api/health/' + path, {
      cache: 'no-store', signal: AbortSignal.timeout(6000)
    })
    const result: unknown = await response.json()
    if (result && typeof result === 'object' && 'status' in result) {
      if (response.ok && result.status === 'ok') return 'ready'
      if (response.status === 503 && result.status === 'unavailable') return 'unavailable'
    }
  } catch {
    // Los fallos de red no permiten inferir el estado de PostgreSQL.
  }
  return 'offline'
}
