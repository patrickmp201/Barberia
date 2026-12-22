import { useEffect, useState } from 'react'

type Scope = { tenantId: string, branchId: string, business: string, location: string, role: string }
type Member = { email: string, role: string, revision: number, active: boolean }
type Mode = 'login' | 'recover' | 'reset'
const titles = {login:'Iniciar sesión', recover:'Solicitar código', reset:'Cambiar contraseña'}
const roles = {owner:'Propietario', administrator:'Administrador', reception:'Recepción', cashier:'Cajero', worker:'Trabajador'}
const labels = {directory:'Directorio', schedule:'Agenda', queue:'Cola'}
function label(values: Record<string,string>, key: string) { return values[key] ?? key }
function record(value: unknown): value is Record<string,unknown> {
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
async function request(path: string, data?: object): Promise<unknown> {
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
  return response.status === 200 ? response.json() : null
}

const path = (s: Scope) => s.tenantId + '/' + s.branchId

export function Security() {
  const [mode, setMode] = useState<Mode>('login')
  const [contexts,setContexts] = useState<Scope[]>()
  const [selected,setSelected] = useState('')
  const [features,setFeatures] = useState<string[]>([])
  const [members,setMembers] = useState<Member[]>()
  const [busy,setBusy] = useState(true)
  const [notice,setNotice] = useState('')
  const [refresh,setRefresh] = useState(0)

  useEffect(() => {
    let current = true
    request('contexts').then(value => {
      if (!Array.isArray(value) || !value.every(scope)) throw Error()
      if (current) setContexts(value)
    }).catch(error => {
      if (current && error.message !== '401') setNotice('No se pudo comprobar la sesión.')
    }).finally(() => { if (current) setBusy(false) })
    return () => {current = false}
  },[refresh])

  function clear() {
    setSelected('')
    setMembers(undefined)
    setFeatures([])
  }
  async function run(action: () => Promise<void>) {
    setBusy(true)
    setNotice('')
    try { await action() }
    catch (error) {
      clear()
      if (error instanceof Error && error.message === '401') setContexts(undefined)
      setNotice('No se pudo completar la operación. Comprueba los datos y el acceso.')
    } finally {setBusy(false)}
  }
  async function select(key: string) {
    clear()
    if (!key) return
    const actions = await request(key + '/actions')
    if (!record(actions) || !Array.isArray(actions.features) || !actions.features.every(f => typeof f === 'string')
      || !Array.isArray(actions.permissions)) throw Error()
    if (actions.permissions.includes('members.manage')) {
      const list = await request(key + '/members')
      if (!Array.isArray(list) || !list.every(member)) throw Error()
      setMembers(list)
    }
    setFeatures(actions.features)
    setSelected(key)
  }
  return <section className="security">
    <small>ACCESO LOCAL</small>
    <h1>{contexts ? 'Tu espacio' : titles[mode]}</h1>
    <p role="status">{busy ? 'Comprobando…' : notice}</p>
    <fieldset disabled={busy}>
      {!contexts ? <form key={mode} onSubmit={event => {
        event.preventDefault()
        const data = Object.fromEntries(new FormData(event.currentTarget))
        void run(async () => {
          await request('account/' + mode,data)
          if (mode === 'login') setRefresh(r => r+1)
          else if (mode === 'recover') {
            setMode('reset')
            setNotice('Si la cuenta existe, recibirás un código válido durante 15 minutos.')
          } else {setMode('login'); setNotice('Contraseña actualizada. Inicia sesión.')}
        })
      }}>
        <label>Correo<input type="email" name="email" autoComplete="username" required /></label>
        {mode === 'reset' && <label>Código de recuperación<input name="code" required /></label>}
        {mode !== 'recover' && <label>Contraseña<input name="password" type="password" required
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={12} maxLength={256}/></label>}
        {mode === 'reset' && <p>Usa 12 caracteres o más, mayúsculas, minúsculas, números y símbolos.</p>}
        <button>{titles[mode]}</button>
        <button className="secondary" type="button" onClick={() => {
          setNotice(''); setMode(mode === 'login' ? 'recover' : 'login')
        }}>{mode === 'login' ? 'Olvidé mi contraseña' : 'Volver al inicio'}</button>
      </form> : <>
        {contexts.length === 0 ? <p>Sin locales asignados.</p> :
          <label>Negocio y sucursal<select value={selected} onChange={e => void run(() => select(e.target.value))}>
            <option value="">Selecciona un local</option>
            {contexts.map(s => <option key={path(s)} value={path(s)}>{s.business} · {s.location} · {label(roles,s.role)}</option>)}
          </select></label>}
        {selected && <p>{features.map(f => label(labels,f)).join(' · ') || 'Sin funciones disponibles.'}</p>}
        {members && <details key={selected}>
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
        <button className="secondary" onClick={() => void run(async () => {
          await request('account/logout',{})
          clear(); setContexts(undefined)
        })}>Cerrar sesión</button>
      </>}
    </fieldset>
  </section>
}
