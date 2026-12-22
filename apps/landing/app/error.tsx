'use client'

export default function ErrorPage({ unstable_retry }: { unstable_retry: () => void }) {
  return <main className="site wrap portal-message">
    <h1>El portal no está disponible</h1>
    <button type="button" className="outline-button" onClick={unstable_retry}>Volver a intentar</button>
  </main>
}
