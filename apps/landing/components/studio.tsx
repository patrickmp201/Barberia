'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowRight, CalendarDays, Clock3, Menu, Scissors, ShieldCheck, Sparkles, Type, X } from 'lucide-react'
import { BookingDesk, prettyDate, services, type Appointment } from './booking-desk'
const themes = [
  { id: 'noir', name: 'Noir dorado', colors: ['#111210', '#c69a60', '#f3eee5'] },
  { id: 'ivory', name: 'Marfil editorial', colors: ['#f5f2ec', '#96754c', '#22231f'] },
  { id: 'copper', name: 'Carbón cobre', colors: ['#242321', '#d0926c', '#f3eee5'] },
] as const
type Theme = typeof themes[number]['id']
type Modal = 'login' | 'panel' | 'style' | null

export function Studio() {
  const [theme, setTheme] = useState<Theme>('noir')
  const [typeface, setTypeface] = useState<'barber' | 'editorial' | 'moderna'>('barber')
  const [menu, setMenu] = useState(false)
  const [modal, setModal] = useState<Modal>(null)
  const [service, setService] = useState(0)
  const [deskRevision, setDeskRevision] = useState(0)
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [loginError, setLoginError] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const lastFocus = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const element = dialog.current
    if (!element) return
    if (modal && !element.open) {
      lastFocus.current = document.activeElement as HTMLElement
      element.showModal()
    } else if (!modal && element.open) {
      element.close()
      lastFocus.current?.focus()
    }
  }, [modal])

  function openBooking(index = 0) {
    setService(index); setDeskRevision(value => value + 1); setMenu(false); setModal(null)
    requestAnimationFrame(() => {
      document.getElementById('agenda')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      document.getElementById('booking-title')?.focus({ preventScroll: true })
    })
  }
  function openLogin() { setLoginError(''); setMenu(false); setModal('login') }
  const close = () => setModal(null)
  return <div className={'site theme-' + theme + ' type-' + typeface}>
    <header className="header">
      <a className="brand" href="#inicio" aria-label="Nava Studio, inicio" onClick={() => setMenu(false)}>
        <span className="brand-mark"><Scissors size={25} strokeWidth={1.6} /></span>
        <span className="brand-name">NAVA <small>STUDIO</small></span>
      </a>
      <nav className={menu ? 'nav open' : 'nav'} aria-label="Navegación principal">
        <a href="#inicio" onClick={() => setMenu(false)}>Inicio</a>
        <a href="#servicios" onClick={() => setMenu(false)}>Servicios</a>
        <a href="#estudio" onClick={() => setMenu(false)}>El estudio</a>
        <a href="#agenda" onClick={() => setMenu(false)}>Agenda</a>
      </nav>
      <div className="header-actions">
        <button className="style-trigger" aria-label="Evaluar estilos visuales" onClick={() => { setMenu(false); setModal('style') }}><Type size={17} /><span>Estilos</span></button>
        <button className="login-link" onClick={openLogin}>Acceder</button>
        <button className="outline-button header-book" onClick={() => openBooking()}><CalendarDays size={17} /> Reservar</button>
        <button className="menu-button" aria-label={menu ? 'Cerrar menú' : 'Abrir menú'} aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? <X /> : <Menu />}</button>
      </div>
    </header>

    <main>
      <section className="hero" id="inicio">
        <div className="hero-photo" />
        <div className="hero-shade" />
        <div className="hero-content wrap">
          <div className="eyebrow"><span className="line" /> BARBERÍA DE AUTOR · LIMA</div>
          <h1>Tu estilo,<br /><em>a tu hora.</em></h1>
          <p>Cortes precisos, atención personalizada y un espacio pensado para ti. Reserva tu próxima visita en minutos.</p>
          <div className="hero-actions">
            <button className="primary-button" onClick={() => openBooking()}><CalendarDays size={18} /> Elegir horario <ArrowRight size={17} /></button>
            <a className="text-button" href="#servicios">Ver servicios <ArrowDown size={17} /></a>
          </div>
        </div>
        <div className="hero-index" aria-hidden="true"><span>01</span><i /> NAVA STUDIO</div>
      </section>

      <BookingDesk key={deskRevision} selectedService={service} onServiceChange={setService} appointments={appointments}
        onConfirm={appointment => setAppointments(previous => [...previous, appointment])} onViewAgenda={() => setModal('panel')} />

      <section className="benefits" aria-label="Nuestra experiencia">
        <div className="wrap benefit-grid">
          <div><Scissors /><span><b>Oficio y precisión</b><small>Cortes personalizados</small></span></div>
          <div><CalendarDays /><span><b>Reserva online</b><small>Elige tu horario</small></span></div>
          <div><Sparkles /><span><b>Experiencia premium</b><small>Atención al detalle</small></span></div>
          <div><ShieldCheck /><span><b>Espacio cuidado</b><small>Higiene y comodidad</small></span></div>
        </div>
      </section>

      <section className="services wrap" id="servicios">
        <div className="section-heading">
          <div><div className="eyebrow"><span className="line" /> NUESTRO CATÁLOGO</div><h2>Servicios del estudio</h2></div>
          <p>Encuentra el servicio ideal para tu próxima visita.</p>
        </div>
        <div className="service-grid">
          {services.map((item, index) => <article className="service-card" key={item.name}>
            <div className={'service-image ' + item.image} role="img" aria-label={'Referencia visual de ' + item.name} />
            <div className="service-body">
              <div className="service-meta"><span><Clock3 size={14} /> {item.minutes} min</span><b>S/ {item.price}</b></div>
              <h3>{item.name}</h3><p>{item.detail}</p>
              <button className="card-action" onClick={() => openBooking(index)}>Reservar <ArrowRight size={16} /></button>
            </div>
          </article>)}
        </div>
      </section>

      <section className="studio-section" id="estudio">
        <div className="wrap studio-grid">
          <div className="studio-image" role="img" aria-label="Interior de un estudio de barbería" />
          <div><div className="eyebrow"><span className="line" /> EL ESTUDIO</div><h2>Un lugar para cuidar tu estilo.</h2>
            <p>En Nava Studio combinamos técnica clásica y tendencias actuales en una experiencia cómoda y cercana.</p>
            <div className="hours"><Clock3 size={19} /> Lunes a sábado · 9:00 a 20:00</div>
          </div>
        </div>
      </section>
      <section className="booking-banner wrap">
        <div><div className="eyebrow"><span className="line" /> AGENDA ONLINE</div><h2>Tu próximo turno empieza aquí.</h2></div>
        <button className="primary-button" onClick={() => openBooking()}>Agendar ahora <ArrowRight size={18} /></button>
      </section>
    </main>
    <footer className="footer">
      <div className="wrap footer-inner">
        <div><span className="brand-name">NAVA <small>STUDIO</small></span><p>Barbería de autor · Demo visual</p></div>
        <div className="theme-picker"><span>Estilo visual</span><div>{themes.map(t => <button key={t.id} className={theme === t.id ? 'theme-option active' : 'theme-option'} onClick={() => setTheme(t.id)} aria-pressed={theme === t.id} title={t.name}>
          <i style={{ background: t.colors[0] }} /><i style={{ background: t.colors[1] }} />{t.name}
        </button>)}</div></div>
      </div>
    </footer>

    <dialog ref={dialog} className="dialog" aria-label="Vistas de demostración" onCancel={close} onClick={event => { if (event.target === event.currentTarget) close() }}>
      <div className="dialog-content">
        <button className="close-button" aria-label="Cerrar ventana" onClick={close}><X size={21} /></button>
        {modal === 'style' && <>
          <div className="eyebrow">DIRECCIÓN VISUAL</div><h2>Estilos del estudio</h2>
          <div className="form-stack">
            <p>Compara las variantes. Los cambios se aplican a esta vista.</p>
            <fieldset className="style-group"><legend>Paleta</legend><div className="style-choices">
              {themes.map(t => <button key={t.id} className="theme-option" aria-pressed={theme === t.id} onClick={() => setTheme(t.id)}>
                <i style={{ background: t.colors[0] }} /><i style={{ background: t.colors[1] }} />{t.name}
              </button>)}
            </div></fieldset>
            <fieldset className="style-group"><legend>Tipografía</legend><div className="type-choices">
              <button aria-pressed={typeface === 'barber'} onClick={() => setTypeface('barber')}><span className="type-sample barber-sample">Aa</span><b>Barbería clásica</b><small>Teko · Montserrat</small></button>
              <button aria-pressed={typeface === 'editorial'} onClick={() => setTypeface('editorial')}><span className="type-sample serif-sample">Aa</span><b>Editorial</b><small>Cormorant Garamond</small></button>
              <button aria-pressed={typeface === 'moderna'} onClick={() => setTypeface('moderna')}><span className="type-sample modern-sample">Aa</span><b>Contemporánea</b><small>Inter</small></button>
            </div></fieldset>
            <button className="primary-button" onClick={close}>Ver resultado <ArrowRight size={16} /></button>
          </div>
        </>}
        {modal === 'login' && <>
          <div className="eyebrow">ACCESO AL ESTUDIO</div><h2>Entrar al panel</h2>
          <form className="form-stack" onSubmit={e => { e.preventDefault(); setLoginError('El acceso real estará disponible al conectar el backend. Usa la demo para explorar el panel.') }}>
            <label>Correo<input type="email" required placeholder="equipo@ejemplo.com" autoComplete="off" /></label>
            <label>Contraseña<input type="password" required placeholder="Contraseña de prueba" autoComplete="off" /></label>
            {loginError && <p role="status">{loginError}</p>}
            <button className="primary-button">Entrar</button>
            <button type="button" className="outline-button" onClick={() => setModal('panel')}>Explorar panel de muestra <ArrowRight size={16} /></button>
          </form>
        </>}
        {modal === 'panel' && <>
          <div className="eyebrow">PANEL · VISTA DE MUESTRA</div><h2>Agenda del estudio</h2>
          <div className="form-stack"><div className="summary"><CalendarDays /><b>Reservas de esta visita</b><span>Local principal · Datos simulados</span></div>
            {appointments.length ? appointments.map((a, i) => <div className="summary" key={i}><b>{a.time} · {a.name}</b><span>{a.service} · {a.professional} · {prettyDate(a.date)}</span></div>) : <p>Aún no hay reservas simuladas. Registra una para verla aquí.</p>}
            <button className="primary-button" onClick={() => openBooking()}>Registrar cita de muestra <ArrowRight size={16} /></button>
          </div>
        </>}
      </div>
    </dialog>
  </div>
}
