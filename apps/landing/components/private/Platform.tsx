import { useEffect, useState, type FormEvent } from 'react'

type Records = Record<string, unknown>
type Target = { key: string, label: string }
type Change = { id: number, kind: string, current: Records, reason: string }
type State = { business: boolean, active: boolean, revision: number }
function record(value: unknown): value is Records {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
export function Platform({request}: {request: (path: string, data?: object) => Promise<unknown>}) {
  const [targets,setTargets] = useState<Target[]>([])
  const [selected,setSelected] = useState('')
  const [history,setHistory] = useState<Change[]>([])
  const [states,setStates] = useState<State[]>([])
  const [notice,setNotice] = useState('')
  const [busy,setBusy] = useState(false)
  const [loaded,setLoaded] = useState(false)
  const [reload,setReload] = useState(0)
  const [right,setRight] = useState(true)
  useEffect(() => {
    let alive = true
    request('platform/contexts').then(value => {
      if (!Array.isArray(value)) return
      const next = value.flatMap(item => record(item) && typeof item.tenantId === 'string'
        && typeof item.branchId === 'string' && typeof item.business === 'string' && typeof item.location === 'string'
        ? [{ key:item.tenantId + '/' + item.branchId, label:item.business + ' · ' + item.location }] : [])
      if (alive) setTargets(next)
    }).catch(() => {})
    return () => { alive = false }
  },[request])

  useEffect(() => {
    if (!selected) return
    let alive = true
    Promise.all([request('platform/' + selected + '/history'),request('platform/' + selected + '/state')]).then(([value,status]) => {
      if (!Array.isArray(value) || !Array.isArray(status)) throw Error()
      const next = value.flatMap(item => {
        if (!record(item) || typeof item.current !== 'string' || typeof item.id !== 'number'
          || typeof item.kind !== 'string' || typeof item.reason !== 'string') return []
        const current: unknown = JSON.parse(item.current)
        return record(current) ? [{id:item.id,kind:item.kind,current,reason:item.reason}] : []
      })
      const currentStates = status.flatMap(state => record(state) && typeof state.business === 'boolean'
        && typeof state.active === 'boolean' && typeof state.revision === 'number'
        ? [{business:state.business,active:state.active,revision:state.revision}] : [])
      if (alive) {setHistory(next); setStates(currentStates); setLoaded(true)}
    }).catch(() => {if (alive) setNotice('No se pudo cargar el historial.')})
    return () => { alive = false }
  },[request,selected,reload])

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    const feature = values.get('feature')
    const effect = values.get('effect')
    const business = values.has('business')
    const kind = right ? 'entitlement' : 'feature_flag'
    const latest = history.find(row => row.kind === kind && row.current.feature === feature
      && (row.current.branch_id === null) === business && (!right || row.current.effect === effect))
    const revision = latest?.current.revision ?? 0
    const data = {feature,business,revision,reason:values.get('reason'),revert:values.has('revert')}
    let payload: object
    if (right) {
      const starts = new Date(String(values.get('starts')))
      const ends = new Date(String(values.get('ends')))
      if (!data.revert && (!Number.isFinite(+starts) || !Number.isFinite(+ends) || +starts >= +ends)) {
        setNotice('Indica un inicio y fin válidos.'); return
      }
      payload = data.revert ? {...data,effect} : {...data,effect,origin:values.get('origin'),starts:starts.toISOString(),ends:ends.toISOString()}
    } else payload = {...data,enabled:values.has('enabled')}
    setBusy(true)
    void request('platform/' + selected + (right ? '/right' : '/flag'),payload).then(() => {
      setNotice('Cambio registrado.'); setLoaded(false); setReload(value => value + 1)
    }).catch(() => setNotice('No se guardó el cambio. Comprueba permisos, vigencia y revisión.'))
      .finally(() => setBusy(false))
  }

  if (!targets.length) return null
  return <details>
    <summary>Administración de plataforma</summary>
    <label>Ámbito de plataforma<select value={selected} disabled={busy} onChange={event => {
      setSelected(event.target.value); setHistory([]); setStates([]); setLoaded(false); setNotice('')
    }}>
      <option value="">Selecciona un local</option>
      {targets.map(target => <option key={target.key} value={target.key}>{target.label}</option>)}
    </select></label>
    {selected && <p role="status">{busy ? 'Guardando…' : notice || (!loaded ? 'Cargando…' : '')}</p>}
    {selected && loaded && <form onSubmit={save}>
      <fieldset disabled={busy}>
        <label>Control<select value={right ? 'right' : 'flag'} onChange={event => setRight(event.target.value === 'right')}>
          <option value="right">Derecho manual</option><option value="flag">Interruptor técnico</option>
        </select></label>
        <label>Capacidad<select name="feature">
          {right && <option value="*">Cobertura</option>}
          <option value="directory">Directorio</option><option value="schedule">Agenda</option><option value="queue">Cola</option>
        </select></label>
        <label><input type="checkbox" name="business" /> Aplicar al negocio completo</label>
        {right ? <>
          <label>Efecto<select name="effect">
            <option value="coverage">Cobertura</option><option value="grant">Conceder</option><option value="exclude">Excluir</option>
          </select></label>
          <label>Origen<select name="origin"><option value="trial">Prueba</option><option value="pilot">Piloto</option></select></label>
          <label>Inicio (hora de este equipo)<input type="datetime-local" name="starts"/></label>
          <label>Vencimiento (hora de este equipo)<input type="datetime-local" name="ends"/></label>
        </> : <label><input type="checkbox" name="enabled" defaultChecked /> Habilitado</label>}
        <label><input type="checkbox" name="revert" /> Revertir la última revisión de este control</label>
        <label>Motivo<input name="reason" maxLength={160} required /></label>
        <button>Aplicar cambio</button>
      </fieldset>
    </form>}
    {selected && loaded && states.map(state => <form key={String(state.business)} onSubmit={event => {
      event.preventDefault()
      const reason = new FormData(event.currentTarget).get('reason')
      setBusy(true)
      void request('platform/' + selected + '/state',{...state,active:!state.active,reason})
        .then(() => {setNotice('Estado actualizado.'); setLoaded(false); setReload(value => value + 1)})
        .catch(() => setNotice('No se actualizó el estado. Comprueba el permiso y la revisión.'))
        .finally(() => setBusy(false))
    }}>
      <h3>{state.business ? 'Estado del negocio' : 'Estado de la sucursal'} · {state.active ? 'Activo' : 'Inactivo'}</h3>
      <label>Motivo del cambio de estado<input name="reason" maxLength={160} required /></label>
      <button className="secondary" disabled={busy}>{state.active ? 'Desactivar' : 'Reactivar'}</button>
    </form>)}
    {history.length > 0 && <details>
      <summary>Historial de cambios</summary>
      <ul>{history.map(change => <li key={change.id}>
        {String(change.current.feature ?? 'Estado operativo')} · revisión {String(change.current.revision)} · {change.reason}
      </li>)}</ul>
    </details>}
  </details>
}
