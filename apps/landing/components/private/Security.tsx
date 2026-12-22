'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronDown, LogOut, Store, UserRound } from 'lucide-react'
import { Configuration } from './Configuration'
import { Platform } from './Platform'

type Scope = { tenantId: string, branchId: string, business: string, location: string, role: string }
type Member = { email: string, role: string, revision: number, active: boolean }
type Mode = 'login' | 'recover' | 'reset' | 'verify'
const titles = {login:'Iniciar sesión', recover:'Solicitar código', reset:'Cambiar contraseña', verify:'Verificar acceso'}
const roles = {owner:'Propietario', administrator:'Administrador', reception:'Recepción', cashier:'Cajero', worker:'Trabajador'}
const labels = {directory:'Directorio', schedule:'Agenda', queue:'Cola'}
function label(values: Record<string,string>, key: string) { return values[key] ?? key }
export function record(value: unknown): value is Record<string,unknown> {
  return typeof value === 'object' && value !== null
}
function scope(value: unknown): value is Scope {
  return record(value) && typeof value.business === 'string' && typeof value.location === 'string'
    && typeof value.role === 'string' && typeof value.tenantId === 'string' && typeof value.branchId === 'string'
}
function member(value: unknown): value is Member {
  return record(value) && typeof value.email === 'string' && typeof value.role === 'string'
    && typeof value.active === 'boolean' && Number.isInteger(value.revision)
}
export async function request(path: string, data?: object): Promise<unknown> {
  const headers = new Headers()
  if (data) {
    const csrf = await request('csrf')
    if (!record(csrf) || typeof csrf.token !== 'string') throw Error()
    headers.set('X-CSRF', csrf.token)
    headers.set('Content-Type','application/json')
  }
  const response = await fetch('/api/security/' + path, {
    method: data ? path.endsWith('/members') ? 'PUT' : 'POST' : 'GET',
    headers, body: JSON.stringify(data), cache:'no-store'
  })
  if (!response.ok) throw Error(String(response.status))
  if (path === 'account/login' && response.status === 202) return {mfaRequired:true}
  return response.status === 200 ? response.json() : null
}

const path = (s: Scope) => s.tenantId + '/' + s.branchId

async function loadScope(key: string) {
  const actions = await request(key + '/actions')
  if (!record(actions) || !Array.isArray(actions.features) || !actions.features.every(f => typeof f === 'string')
    || !Array.isArray(actions.permissions)) throw Error()
  let members: Member[] | undefined
  if (actions.permissions.includes('members.manage')) {
    const list = await request(key + '/members')
    if (!Array.isArray(list) || !list.every(member)) throw Error()
    members = list
  }
  return {features:actions.features, members}
}

export function Security({ accessPage = false }: { accessPage?: boolean }) {
  const router = useRouter()
  const [mode, setMode] = useState<Mode>('login')
  const [contexts,setContexts] = useState<Scope[]>()
  const [selected,setSelected] = useState('')
  const [features,setFeatures] = useState<string[]>([])
  const [members,setMembers] = useState<Member[]>()
  const [busy,setBusy] = useState(true)
  const [notice,setNotice] = useState('')
  const [refresh,setRefresh] = useState(0)
  const [onboarding,setOnboarding] = useState(false)
  const [mfaEnabled,setMfaEnabled] = useState(false)
  const [mfaSecret,setMfaSecret] = useState('')
  const openedScope = useRef(false)

  useEffect(() => {
    let current = true
    request('contexts').then(async value => {
      if (!Array.isArray(value) || !value.every(scope)) throw Error()
      if (!current) return
      if (accessPage) { router.replace('/panel'); return }
      setContexts(value)
      if (openedScope.current || !value.length) return
      const first = value[0]
      const key = path(first)
      const access = await loadScope(key)
      if (!current) return
      openedScope.current = true
      setFeatures(access.features)
      setMembers(access.members)
      setSelected(key)
    }).catch(error => {
      if (current && error.message !== '401') setNotice('No se pudo comprobar la sesión.')
      if (current && error.message === '401' && !accessPage) router.replace('/acceso')
    }).finally(() => { if (current) setBusy(false) })
    return () => {current = false}
  },[accessPage,refresh,router])

  useEffect(() => {
    if (!contexts) return
    let current = true
    request('registration').then(value => {
      if (current) setOnboarding(record(value) && value.allowed === true)
    }).catch(() => { if (current) setOnboarding(false) })
    return () => { current = false }
  },[contexts])

  useEffect(() => {
    if (!contexts) return
    let active = true
    request('mfa/status').then(value => { if (active && record(value)) setMfaEnabled(value.enabled === true) })
      .catch(() => { if (active) setMfaEnabled(false) })
    return () => { active = false }
  },[contexts])

  function clear() {
    setSelected('')
    setMembers(undefined)
    setFeatures([])
  }
  async function run(action: () => Promise<void>, failure = 'No se pudo completar la operación. Comprueba los datos y el acceso.') {
    setBusy(true)
    setNotice('')
    try { await action() }
    catch (error) {
      clear()
      if (error instanceof Error && error.message === '401') {
        openedScope.current = false
        setContexts(undefined)
      }
      setNotice(error instanceof Error && error.message === '401' ? failure : 'No se pudo completar la operación. Inténtalo de nuevo.')
    } finally {setBusy(false)}
  }
  async function select(key: string) {
    clear()
    if (!key) return
    const access = await loadScope(key)
    setMembers(access.members)
    setFeatures(access.features)
    setSelected(key)
  }
  const current = contexts?.find(context => path(context) === selected)
  return <section className={contexts ? 'security workspace-session' : 'security sign-in'}>
    {contexts ? <header className="session-bar">
      {contexts.length ? <label className="scope-control">
        <span className="sr-only">Negocio y sucursal</span>
        <Store size={17} aria-hidden="true" />
        <select value={selected} disabled={busy} onChange={e => void run(() => select(e.target.value))}>
          <option value="">Selecciona un local</option>
          {contexts.map(s => <option key={path(s)} value={path(s)}>{s.business} · {s.location}</option>)}
        </select>
      </label> : <span className="workspace-brand">Plataforma de servicios</span>}
      <details className="profile-menu">
        <summary aria-label="Perfil">
          <span className="profile-icon"><UserRound size={17} aria-hidden="true" /></span>
          <span className="profile-role">{current ? label(roles,current.role) : 'Mi cuenta'}</span>
          <ChevronDown size={15} aria-hidden="true" />
        </summary>
        <div className="profile-popup">
          <button className="secondary logout" disabled={busy} onClick={() => void run(async () => {
            await request('account/logout',{})
            openedScope.current = false
            clear(); setOnboarding(false); setContexts(undefined)
            router.replace('/acceso')
          })}><LogOut size={16} aria-hidden="true" /> Cerrar sesión</button>
        </div>
      </details>
    </header> : <header className="workspace-heading">
      <div>
        <p className="workspace-brand"><Store size={18} aria-hidden="true" /> Plataforma de servicios</p>
        <h1>{titles[mode]}</h1>
      </div>
    </header>}
    <div className="workspace-status" role="status">{busy ? 'Comprobando…' : notice}</div>
    <fieldset disabled={busy}>
      {!contexts ? <form key={mode} onSubmit={event => {
        event.preventDefault()
        const data = Object.fromEntries(new FormData(event.currentTarget))
        void run(async () => {
          const response = await request('account/' + mode,data)
          if (mode === 'login' && record(response) && response.mfaRequired === true) setMode('verify')
          else if (mode === 'login' || mode === 'verify') {
            setMode('login')
            setRefresh(r => r+1)
          }
          else if (mode === 'recover') {
            setMode('reset')
            setNotice('Si la cuenta existe, recibirás un código válido durante 15 minutos.')
          } else {setMode('login'); setNotice('Contraseña actualizada. Inicia sesión.')}
        }, mode === 'login' ? 'El correo o la contraseña no se pudieron validar. Puedes recuperar el acceso.'
          : mode === 'verify' ? 'El código del autenticador no se pudo validar.' : undefined)
      }}>
        {mode !== 'verify' && <label>Correo<input type="email" name="email" autoComplete="username" required /></label>}
        {mode === 'verify' && <label>Código del autenticador<input name="code" inputMode="numeric"
          autoComplete="one-time-code" pattern="[0-9]{6}" required maxLength={6} /></label>}
        {mode === 'reset' && <label>Código de recuperación<input name="code" required /></label>}
        {(mode === 'login' || mode === 'reset') && <label>Contraseña<input name="password" type="password" required
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={12} maxLength={256}/></label>}
        {mode === 'reset' && <p>Usa 12 caracteres o más, mayúsculas, minúsculas, números y símbolos.</p>}
        <button className="sign-in-action">{titles[mode]}</button>
        <button className="secondary" type="button" onClick={() => {
          setNotice(''); setMode(mode === 'login' ? 'recover' : 'login')
        }}>{mode === 'login' ? 'Olvidé mi contraseña' : 'Volver al inicio'}</button>
      </form> : <>
        <Platform request={request} />
        {onboarding && <details>
          <summary>Registrar negocio</summary>
          <form onSubmit={event => {
            event.preventDefault()
            const input = Object.fromEntries(new FormData(event.currentTarget))
            void run(async () => {
              await request('registration',input); setOnboarding(false); setRefresh(value => value + 1)
              setNotice('Negocio registrado. Selecciona el local para consultar su acceso.')
            })
          }}>
            <label>Nombre del negocio<input name="name" required maxLength={100} /></label>
            <label>Nombre del primer local<input name="location" required maxLength={100} /></label>
            <label>Motivo del alta<input name="reason" required maxLength={160} /></label>
            <button>Registrar negocio</button>
          </form>
        </details>}
        {contexts.length === 0 && <p>Sin locales operativos asignados.</p>}
        {contexts.length > 0 && !selected && !busy && <div className="workspace-empty">Selecciona una sucursal para abrir su configuración.</div>}
        <details className="access-panel">
          <summary>Autenticación de dos factores</summary>
          <p>{mfaEnabled ? 'El autenticador protege las acciones sensibles.' : 'Activa un autenticador antes de gestionar el alta empresarial.'}</p>
          {!mfaEnabled ? <>
            <button type="button" className="secondary" onClick={() => void run(async () => {
              const value = await request('mfa/enroll', {})
              if (!record(value) || typeof value.secret !== 'string') throw Error()
              setMfaSecret(value.secret)
            })}>Preparar autenticador</button>
            {mfaSecret && <form onSubmit={event => {
              event.preventDefault(); const data = new FormData(event.currentTarget)
              void run(async () => { await request('mfa/confirm',{code:data.get('code')}); setMfaEnabled(true); setMfaSecret('') })
            }}><p>Clave de configuración: <code>{mfaSecret}</code></p>
              <label>Código de seis dígitos<input name="code" inputMode="numeric" pattern="[0-9]{6}" required /></label>
              <button>Confirmar autenticador</button></form>}
          </> : <form onSubmit={event => {
            event.preventDefault(); const data = new FormData(event.currentTarget)
            void run(async () => { await request('mfa/disable',{code:data.get('code')}); setMfaEnabled(false); setContexts(undefined); router.replace('/acceso') })
          }}><label>Código actual para desactivar<input name="code" inputMode="numeric" pattern="[0-9]{6}" required /></label>
            <button className="secondary">Desactivar y volver a iniciar sesión</button></form>}
        </details>
        {selected && <p className="scope-capabilities">{features.map(f => label(labels,f)).join(' · ') || 'Sin funciones disponibles.'}</p>}
        {selected && members && features.includes('directory') && <Configuration key={'configuration:' + selected}
          scope={selected} schedule={features.includes('schedule')} request={request}
          onBranchCreated={() => setRefresh(value => value + 1)} />}
        {selected && members && features.includes('directory') && <Publication scope={selected} request={request} />}
        {members && <details className="access-panel" key={'members:' + selected}>
          <summary>Administrar accesos</summary>
          {members.map(m => <p key={m.email}>{m.email} · {label(roles,m.role)} · {m.active ? 'Activo' : 'Inactivo'}</p>)}
          <form onSubmit={event => {
            event.preventDefault()
            const data = new FormData(event.currentTarget)
            const email = String(data.get('email')).trim()
            const revision = members.find(m => m.email.toLowerCase() === email.toLowerCase())?.revision ?? 0
            void run(async () => {
              await request(selected+'/members',{email,revision,role:data.get('role'),active:data.has('active'),reason:data.get('reason')})
              await select(selected)
              setNotice('Acceso actualizado.')
            })
          }}>
            <label>Correo de cuenta existente<input type="email" name="email" required /></label>
            <label>Rol<select name="role" defaultValue="worker">{Object.entries(roles).filter(([k]) => k !== 'owner')
              .map(([k,v]) => <option key={k} value={k}>{v}</option>)}</select></label>
            <label><input name="active" type="checkbox" defaultChecked /> Acceso activo</label>
            <label>Motivo sin datos sensibles<input name="reason" required maxLength={160}/></label>
            <button>Guardar acceso</button>
          </form>
        </details>}
      </>}
    </fieldset>
  </section>
}

function Publication({scope,request}:{scope:string,request:(path:string,data?:object)=>Promise<unknown>}) {
  const [value,setValue]=useState<Record<string,unknown>>({})
  const [message,setMessage]=useState('')
  useEffect(()=>{let live=true;request(scope+'/publication').then(result=>{if(live&&record(result))setValue(result)}).catch(()=>{if(live)setMessage('No se pudo consultar la publicación.')});return()=>{live=false}},[scope,request])
  return <details className="access-panel"><summary>Publicación del portal</summary>
    <form onSubmit={event=>{event.preventDefault();const data=new FormData(event.currentTarget);void request(scope+'/publication',{
      slug:data.get('slug'),locationSlug:data.get('locationSlug'),published:data.has('published'),showProducts:data.has('showProducts'),
      palette:data.get('palette'),picture:data.get('picture'),workers:[...data.getAll('workers')],reason:data.get('reason')
    }).then(()=>setMessage('Publicación guardada.')).catch(()=>setMessage('No se pudo guardar; revisa derechos, nombres y selección de trabajadores.'))}}>
      <label>Nombre del enlace<input name="slug" defaultValue={String(value.slug??'')} required maxLength={60} pattern="[a-z0-9]+(-[a-z0-9]+)*" /></label>
      <label>Nombre de esta sucursal<input name="locationSlug" defaultValue={String(value.locationSlug??'')} required maxLength={60} pattern="[a-z0-9]+(-[a-z0-9]+)*" /></label>
      <label><input name="published" type="checkbox" defaultChecked={value.published===true}/> Publicada</label>
      <label><input name="showProducts" type="checkbox" defaultChecked={value.showProducts===true}/> Mostrar productos</label>
      <label>Tema<select name="palette" defaultValue={String(value.palette??'noir')}><option value="noir">Negro</option><option value="copper">Cobre</option><option value="ivory">Marfil</option></select></label>
      <label>Fotografía<select name="picture" defaultValue={String(value.picture??'studio-hero')}><option value="studio-hero">Portada</option><option value="studio-services">Servicios</option></select></label>
      <fieldset><legend>Profesionales publicados</legend>{Array.isArray(value.workerOptions) && value.workerOptions.map(worker=>record(worker)
        && typeof worker.id==='string' && typeof worker.name==='string' ? <label key={worker.id}>
          <input type="checkbox" name="workers" value={worker.id} defaultChecked={Array.isArray(value.workers)&&value.workers.includes(worker.id)} /> {worker.name}
        </label> : null)}</fieldset>
      <label>Motivo<input name="reason" required maxLength={160}/></label>
      <button>Guardar publicación</button><p role="status">{message}</p>
    </form>
  </details>
}
