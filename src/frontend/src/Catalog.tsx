import { useEffect, useState } from 'react'

type Item = { kind: string, name: string, price: number | null, duration: number | null, image: string | null, alt: string | null }
type PublicCatalog = {
  name: string,
  theme: { name: string, description: string, dark: boolean, accent?: string, image?: string, alt?: string } | null,
  items: Item[]
}
function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
function item(value: unknown): value is Item {
  return record(value) && typeof value.kind === 'string' && typeof value.name === 'string'
    && (value.price === null || typeof value.price === 'number') && (value.duration === null || typeof value.duration === 'number')
    && (value.image === null || typeof value.image === 'string') && (value.alt === null || typeof value.alt === 'string')
}
function catalog(value: unknown): value is PublicCatalog {
  return record(value) && typeof value.name === 'string' && Array.isArray(value.items) && value.items.every(item)
    && (value.theme === null || (record(value.theme) && typeof value.theme.name === 'string'
      && typeof value.theme.description === 'string' && typeof value.theme.dark === 'boolean'
      && (value.theme.accent === undefined || typeof value.theme.accent === 'string')
      && (value.theme.image === undefined || typeof value.theme.image === 'string')
      && (value.theme.alt === undefined || typeof value.theme.alt === 'string')))
}
const money = new Intl.NumberFormat('es-PE', {style:'currency',currency:'PEN'})

export function Catalog({path}: {path: string}) {
  const [view,setView] = useState<PublicCatalog>()
  const [failed,setFailed] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    fetch('/api' + path,{cache:'no-store',signal:controller.signal}).then(async response => {
      if (!response.ok) throw Error()
      const result: unknown = await response.json()
      if (!catalog(result)) throw Error()
      if (!controller.signal.aborted) setView(result)
    }).catch(() => {if (!controller.signal.aborted) setFailed(true)})
    return () => controller.abort()
  },[path])
  return <main className="workspace"><section className="theme-preview" data-dark={view?.theme?.dark} data-accent={view?.theme?.accent}>
    {view?.theme?.image?.startsWith('data:image/png;base64,') && <img className="catalog-image"
      src={view.theme.image} alt={view.theme.alt ?? ''} />}
    <h1>{view?.theme?.name ?? view?.name ?? 'Catálogo del local'}</h1>
    {view?.theme && <p>{view.theme.description}</p>}
    {!view ? <p role="status">{failed ? 'Este catálogo no está disponible.' : 'Cargando catálogo…'}</p>
      : view.items.length ? <ul className="public-items">{view.items.map((entry,index) => <li key={index}>
        {entry.image?.startsWith('data:image/png;base64,') && <img className="catalog-image"
          src={entry.image} alt={entry.alt ?? ''} loading="lazy" />}
        <strong>{entry.name}</strong>
        {entry.duration !== null && <span>{entry.duration} min</span>}
        {entry.price !== null && <span>{money.format(entry.price)}</span>}
      </li>)}</ul> : <p>Aún no hay productos o servicios publicados.</p>}
  </section></main>
}
