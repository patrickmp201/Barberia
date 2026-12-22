import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { probe, type State } from './health'
import { Security } from './Security'
import { Catalog } from './Catalog'
import './styles.css'

const label: Record<State, string> = {
  checking: 'Comprobando…', ready: 'Disponible', offline: 'Sin respuesta',
  unavailable: 'No disponible', unknown: 'Sin verificar'
}

function App() {
  const [attempt, setAttempt] = useState(0)
  const [api, setApi] = useState<State>('checking')
  const [db, setDb] = useState<State>('checking')
  useEffect(() => {
    let current = true
    async function check() {
      const live = await probe('live')
      if (!current) return
      setApi(live)
      const ready = live === 'ready' ? await probe('ready') : 'unknown'
      if (current) setDb(ready)
    }
    void check()
    return () => { current = false }
  }, [attempt])

  const busy = db === 'checking'
  if (location.protocol === 'https:') return <main className="workspace">
    <header>Plataforma de servicios</header>
    <Security />
  </main>
  return <main>
    <header><span aria-hidden="true">◫</span> Plataforma de servicios</header>
    <section>
      <h1>Estado del entorno</h1>
      <dl aria-live="polite">
        <dt>Interfaz web</dt><dd data-state="ready">Disponible</dd>
        <dt>API</dt><dd data-state={api}>{label[api]}</dd>
        <dt>PostgreSQL</dt><dd data-state={db}>{label[db]}</dd>
      </dl>
      <button disabled={busy} onClick={() => {
        setApi('checking')
        setDb('checking')
        setAttempt(attempt + 1)
      }}>Volver a comprobar</button>
    </section>
  </main>
}

const root = document.getElementById('root')
if (root) createRoot(root).render(location.pathname.startsWith('/catalog/')
  ? <Catalog path={location.pathname} /> : <App />)
