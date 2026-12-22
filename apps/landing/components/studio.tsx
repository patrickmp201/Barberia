'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowDown, CalendarDays, Clock3, MapPin, Menu, Scissors, X } from 'lucide-react'
import { publicImage, type PublicItem, type PublicPortal } from '../modules/portal'

const currency = new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' })

function Offer({ title, items }: { title: string; items: PublicItem[] }) {
  return <section className="services wrap" id={title === 'Servicios' ? 'servicios' : 'productos'}>
    <div className="section-heading"><h2>{title}</h2></div>
    {items.length ? <div className="service-grid">{items.map((item, index) => {
      const image = publicImage(item.image)
      return <article className="service-card" key={index}>
        {image && <ImageAsset src={image} alt={item.alt ?? ''} className="published-image" />}
        <div className="service-body">
          <h3>{item.name}</h3>
          <div className="service-meta">
            {item.duration !== null && <span><Clock3 size={14} aria-hidden="true" /> {item.duration} min</span>}
            {item.price !== null && <b>{currency.format(item.price)}</b>}
          </div>
        </div>
      </article>
    })}</div> : <p>Todavía no hay servicios publicados.</p>}
  </section>
}

function ImageAsset({ src, alt, className }: { src: string; alt: string; className: string }) {
  // Public PNG uploads already have bounded dimensions and a validated alternative description.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className={className} />
}

export function Studio({ portal }: { portal: PublicPortal }) {
  const [menu, setMenu] = useState(false)
  const { theme, items } = portal.catalog
  const services = items.filter(item => item.kind === 'service')
  const products = items.filter(item => item.kind === 'product')
  const name = theme?.name ?? portal.business
  const logo = publicImage(theme?.image)
  const palette = portal.palette ?? (theme && !theme.dark ? 'ivory' : 'noir')
  return <div className={'site theme-' + palette + ' type-barber'}>
    <header className="header">
      <Link className="brand" href={'/' + portal.slug}>
        {logo ? <ImageAsset src={logo} alt={theme?.alt ?? ''} className="portal-logo" />
          : <span className="brand-mark"><Scissors size={23} aria-hidden="true" /></span>}
        <span className="brand-name">{portal.business}</span>
      </Link>
      <nav className={menu ? 'nav open' : 'nav'} id="portal-nav" aria-label="Navegación principal">
        <a href="#servicios" onClick={() => setMenu(false)}>Servicios</a>
        {products.length > 0 && <a href="#productos" onClick={() => setMenu(false)}>Productos</a>}
        <a href="#estudio" onClick={() => setMenu(false)}>El estudio</a>
      </nav>
      <div className="header-actions">
        <Link className="login-link" href="/acceso">Acceder</Link>
        <a className="outline-button header-book" href="#reservar"><CalendarDays size={17} aria-hidden="true" /> Reservar</a>
        <button type="button" className="menu-button" aria-controls="portal-nav"
          aria-label={menu ? 'Cerrar menú' : 'Abrir menú'} aria-expanded={menu}
          onClick={() => setMenu(!menu)}>{menu ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}</button>
      </div>
    </header>
    <main>
      <section className="hero" aria-labelledby="portal-title">
        {portal.picture && <div className="hero-photo" data-picture={portal.picture} aria-hidden="true" />}
        {portal.picture && <div className="hero-shade" />}
        <div className="hero-content wrap">
          <div className="eyebrow"><span className="line" /> {portal.location}</div>
          <h1 id="portal-title">{name}</h1>
          {(theme?.description || portal.description) && <p>{theme?.description ?? portal.description}</p>}
          <div className="hero-actions">
            <a className="primary-button" href="#reservar"><CalendarDays size={18} aria-hidden="true" /> Reservar</a>
            <a className="text-button" href="#servicios">Ver servicios <ArrowDown size={17} aria-hidden="true" /></a>
          </div>
        </div>
      </section>
      <Offer title="Servicios" items={services} />
      {products.length > 0 && <Offer title="Productos" items={products} />}
      <section className="studio-section" id="estudio">
        <div className="wrap studio-grid">
          {portal.picture && <div className="studio-image" aria-hidden="true" />}
          <div>
            <h2>{portal.location}</h2>
            {portal.description && <p>{portal.description}</p>}
            {portal.address && <p className="hours"><MapPin size={19} aria-hidden="true" />{portal.address}</p>}
            {portal.hours && <p className="hours"><Clock3 size={19} aria-hidden="true" />{portal.hours}</p>}
            {portal.team.length > 0 && <div className="public-team">
              <h3>Profesionales</h3>
              <ul>{portal.team.map((person, index) => <li key={index}><strong>{person.name}</strong><span>{person.title}</span></li>)}</ul>
            </div>}
          </div>
        </div>
      </section>
      <section className="booking-banner wrap" id="reservar">
        <div><h2>Reservas</h2><p>La reserva en línea aún no está habilitada para este local.</p></div>
      </section>
    </main>
    <footer className="footer">
      <div className="wrap footer-inner">
        <span className="brand-name">{portal.business}</span>
        {portal.locations.length > 1 && <nav aria-label="Sucursales" className="public-locations">
          {portal.locations.map(location => <Link key={location.slug} href={'/' + portal.slug + '/' + location.slug}
            aria-current={location.slug === portal.branchSlug ? 'page' : undefined}>{location.name}</Link>)}
        </nav>}
      </div>
    </footer>
  </div>
}
