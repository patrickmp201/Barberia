'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { ArrowLeft, ArrowRight, CalendarDays, Check, ChevronLeft, ChevronRight, Clock3, Scissors, UserRound, X } from 'lucide-react'

export const services = [
  { name: 'Corte clásico', detail: 'Perfilado y acabado a tu medida.', price: 45, minutes: 35, image: 'cut' },
  { name: 'Barba premium', detail: 'Ritual de toalla caliente y perfilado.', price: 35, minutes: 25, image: 'beard' },
  { name: 'Lavado y estilo', detail: 'Limpieza profunda y peinado.', price: 25, minutes: 20, image: 'wash' },
  { name: 'Corte + barba', detail: 'La experiencia completa del estudio.', price: 70, minutes: 60, image: 'studio' },
]
const professionals = [
  { name: 'Mateo', specialty: 'Corte clásico' },
  { name: 'Andrés', specialty: 'Barba y perfilado' },
  { name: 'Diego', specialty: 'Estilo contemporáneo' },
]
const times = ['09:00', '10:00', '11:30', '14:00', '15:30', '17:00', '18:30']
const weekdays = ['L', 'M', 'X', 'J', 'V', 'S', 'D']
const labels = ['Servicio', 'Profesional', 'Fecha y hora', 'Confirmación']
export type Appointment = { service: string; professional: string; date: string; time: string; name: string; minutes: number }

function todayInLima() {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date())
  const part = (type: string) => parts.find(p => p.type === type)?.value ?? ''
  return `${part('year')}-${part('month')}-${part('day')}`
}
const subscribeToDate = () => () => {}
const serverDate = () => ''
function asDate(value: string) { return new Date(value + 'T12:00:00Z') }
function iso(date: Date) { return date.toISOString().slice(0, 10) }
export function prettyDate(value: string) {
  return asDate(value).toLocaleDateString('es-PE', { day: 'numeric', month: 'long', timeZone: 'UTC' })
}
function monthStart(value: string) { return value.slice(0, 7) + '-01' }
function shiftMonth(value: string, offset: number) {
  const date = asDate(monthStart(value))
  date.setUTCMonth(date.getUTCMonth() + offset)
  return iso(date)
}
function minutesAt(time: string) {
  const [hour, minute] = time.split(':').map(Number)
  return hour * 60 + minute
}

type Props = {
  selectedService: number
  onServiceChange: (index: number) => void
  appointments: Appointment[]
  onConfirm: (appointment: Appointment) => void
  onViewAgenda: () => void
}

export function BookingDesk({ selectedService, onServiceChange, appointments, onConfirm, onViewAgenda }: Props) {
  const today = useSyncExternalStore(subscribeToDate, todayInLima, serverDate)
  const [chosenDate, setDate] = useState('')
  const [chosenMonth, setMonth] = useState('')
  const date = chosenDate || today
  const month = chosenMonth || (today ? monthStart(today) : '')
  const [professional, setProfessional] = useState(professionals[0].name)
  const [time, setTime] = useState('10:00')
  const [step, setStep] = useState(0)
  const [name, setName] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const confirmation = useRef<HTMLDialogElement>(null)
  const confirmButton = useRef<HTMLButtonElement>(null)
  const selected = services[selectedService]

  useEffect(() => {
    const dialog = confirmation.current
    if (!dialog) return
    if (confirmed && !dialog.open) dialog.showModal()
    if (!confirmed && dialog.open) { dialog.close(); confirmButton.current?.focus() }
  }, [confirmed])

  function available(slot: string) {
    const start = minutesAt(slot)
    const end = start + selected.minutes
    return !appointments.some(a => a.date === date && a.professional === professional
      && start < minutesAt(a.time) + a.minutes && end > minutesAt(a.time))
      && !(professional === 'Andrés' && slot === '11:30')
  }
  const validTime = !!time && available(time)
  const first = month ? asDate(month) : null
  const offset = first ? (first.getUTCDay() + 6) % 7 : 0
  const total = first ? new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate() : 0
  const monthLabel = first?.toLocaleDateString('es-PE', { month: 'long', year: 'numeric', timeZone: 'UTC' }) ?? 'Calendario'

  function submit() {
    if (!date || !validTime || !name.trim()) return
    onConfirm({ service: selected.name, professional, date, time, name: name.trim(), minutes: selected.minutes })
    setConfirmed(true)
  }
  function finish() { setConfirmed(false); setName(''); setTime(''); setStep(2) }
  function advance(next: number) { setStep(next) }

  return <section className="booking-desk wrap" id="agenda" aria-labelledby="booking-title">
    <div className="desk-heading">
      <div><div className="eyebrow"><span className="line" /> RESERVAS · DEMO</div><h2 id="booking-title" tabIndex={-1}>Agenda tu visita</h2></div>
      <div className="desk-hours"><Clock3 size={19} /><span><small>HORARIO DEL ESTUDIO</small>Lun – sáb · 9:00 a 20:00</span></div>
    </div>
    <nav className="desk-steps" aria-label="Pasos de reserva">
      {labels.map((label, i) => <button key={label} className={step === i ? 'desk-step current' : 'desk-step'} aria-current={step === i ? 'step' : undefined} onClick={() => advance(i)}>
        <span>{String(i + 1).padStart(2, '0')}</span><b>{label}</b>
      </button>)}
    </nav>
    <div className="desk-grid">
      <section className="desk-column" data-active={step === 0}>
        <h3><Scissors size={17} /> Servicio</h3>
        <div className="desk-options">{services.map((s, i) => <button key={s.name} className={selectedService === i ? 'desk-option selected' : 'desk-option'} aria-pressed={selectedService === i} onClick={() => onServiceChange(i)}>
          <span><b>{s.name}</b><small>{s.minutes} min · S/ {s.price}</small></span>{selectedService === i && <Check size={15} />}
        </button>)}</div>
      </section>
      <section className="desk-column" data-active={step === 1}>
        <h3><UserRound size={17} /> Profesional</h3>
        <div className="desk-options">{professionals.map(p => <button key={p.name} className={professional === p.name ? 'desk-option selected' : 'desk-option'} aria-pressed={professional === p.name} onClick={() => { setProfessional(p.name); setTime('') }}>
          <span className="professional-initial">{p.name[0]}</span><span><b>{p.name}</b><small>{p.specialty}</small></span>
        </button>)}</div>
      </section>
      <section className="desk-column calendar-column" data-active={step === 2}>
        <h3><CalendarDays size={17} /> Fecha y hora</h3>
        <div className="calendar">
          <div className="calendar-head">
            <button aria-label="Mes anterior" disabled={!today || month <= monthStart(today)} onClick={() => setMonth(shiftMonth(month, -1))}><ChevronLeft size={16} /></button>
            <b>{monthLabel}</b>
            <button aria-label="Mes siguiente" disabled={!month || month >= shiftMonth(today, 2)} onClick={() => setMonth(shiftMonth(month, 1))}><ChevronRight size={16} /></button>
          </div>
          <div className="calendar-grid">
            {weekdays.map((d, i) => <small key={i}>{d}</small>)}
            {Array.from({ length: offset }, (_, i) => <span key={'empty' + i} />)}
            {Array.from({ length: total }, (_, i) => {
              const value = month.slice(0, 8) + String(i + 1).padStart(2, '0')
              return <button key={value} aria-label={prettyDate(value)} aria-pressed={date === value} disabled={value < today}
                className={date === value ? 'day active' : 'day'} onClick={() => { setDate(value); setTime('') }}>{i + 1}</button>
            })}
          </div>
        </div>
        <div className="slot-label">Horarios de muestra</div>
        <div className="slot-grid">{times.map(t => <button key={t} className={time === t ? 'slot active' : 'slot'} aria-pressed={time === t} disabled={!available(t)} onClick={() => setTime(t)}>{t}</button>)}</div>
      </section>
      <section className="desk-column summary-column" data-active={step === 3}>
        <h3><Check size={17} /> Resumen</h3>
        <dl className="desk-summary">
          <div><dt>Servicio</dt><dd>{selected.name}</dd></div>
          <div><dt>Profesional</dt><dd>{professional}</dd></div>
          <div><dt>Fecha</dt><dd>{date ? prettyDate(date) : '—'}</dd></div>
          <div><dt>Horario</dt><dd>{validTime ? time : 'Elige un horario'}</dd></div>
          <div className="summary-total"><dt>Total</dt><dd>S/ {selected.price}</dd></div>
        </dl>
        <button ref={confirmButton} className="primary-button confirm-button" disabled={!date || !validTime} onClick={() => { setStep(3); confirmation.current?.showModal() }}>Confirmar reserva <ArrowRight size={16} /></button>
        <small className="demo-note">Simulación visual · sin envío de datos</small>
      </section>
    </div>
    <div className="mobile-steps">
      {step > 0 && <button className="outline-button" onClick={() => advance(step - 1)}><ArrowLeft size={16} /> Atrás</button>}
      {step < 3 && <button className="primary-button" disabled={step === 2 && !validTime} onClick={() => advance(step + 1)}>Siguiente <ArrowRight size={16} /></button>}
    </div>
    <dialog ref={confirmation} className="dialog" aria-label="Confirmación de cita simulada" onClose={() => { setName(''); setConfirmed(false) }}>
      <div className="dialog-content">
        <button className="close-button" aria-label="Cerrar confirmación" onClick={() => confirmation.current?.close()}><X size={18} /></button>
        {confirmed ? <div className="form-stack"><div className="eyebrow">RESERVA SIMULADA</div><h2>Cita registrada</h2>
          <p>{selected.name} · {professional} · {date && prettyDate(date)} · {time}</p>
          <button className="primary-button" onClick={() => { finish(); onViewAgenda() }}>Ver agenda de muestra <ArrowRight size={16} /></button>
          <button className="outline-button" onClick={finish}>Cerrar</button>
        </div> : <form className="form-stack" onSubmit={e => { e.preventDefault(); submit() }}>
          <div className="eyebrow">DEMO · SIN ENVÍO DE DATOS</div><h2>Confirmar cita</h2>
          <p>{selected.name} · {professional} · {date && prettyDate(date)} · {time}</p>
          <label>Nombre de demostración<input required maxLength={60} value={name} onChange={e => setName(e.target.value)} placeholder="Nombre de prueba" /></label>
          <button className="primary-button">Confirmar demo <Check size={16} /></button>
        </form>}
      </div>
    </dialog>
  </section>
}
