import Link from 'next/link'

export default function NotFound() {
  return <main className="site wrap portal-message">
    <h1>Portal no disponible</h1>
    <Link className="outline-button" href="/">Volver al inicio</Link>
  </main>
}
