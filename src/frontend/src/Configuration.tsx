import { useEffect, useState, type FormEvent } from 'react'

const modules = {
  business: 'Negocio', location: 'Sucursales', worker: 'Trabajadores', service: 'Servicios',
  hours: 'Horarios y descansos', commission: 'Comisiones', product: 'Productos',
  theme: 'Identidad visual', settings: 'Catálogo del local',
  'business-settings': 'Catálogo del negocio', 'schedule-settings': 'Ajustes de horarios'
}
type Kind = keyof typeof modules
type Values = Record<string, unknown>
type Entry = { id: string, revision: number, active: boolean, data: Values }
type Field = { key: string, label: string, type?: 'number' | 'time' | 'checkbox' | 'worker' | 'accent', min?: number, max?: number, step?: number }
const name: Field = {key:'name', label:'Nombre'}
const description: Field = {key:'description', label:'Descripción', max:500}
const price: Field = {key:'price', label:'Precio (S/)', type:'number', min:0, max:999999, step:0.01}
const visible: Field = {key:'visible', label:'Visible en el catálogo', type:'checkbox'}
const worker: Field = {key:'workerId', label:'Trabajador', type:'worker'}
const fields: Record<Kind, Field[]> = {
  business: [name,description],
  location: [name,{key:'address',label:'Dirección',max:240},{key:'timeZone',label:'Zona horaria IANA'}],
  worker: [name,{key:'title',label:'Puesto'}],
  service: [name,price,{key:'duration',label:'Duración (minutos)',type:'number',min:5,max:1440},visible],
  hours: [worker,{key:'day',label:'Día (1 lunes, 7 domingo)',type:'number',min:1,max:7},
    {key:'start',label:'Inicio',type:'time'},{key:'end',label:'Fin',type:'time'},
    {key:'break',label:'Descanso',type:'checkbox'}],
  commission: [worker,{key:'percent',label:'Comisión (%)',type:'number',min:0,max:100,step:0.01}],
  product: [name,price,visible],
  theme: [name,description,{key:'dark',label:'Tema oscuro',type:'checkbox'},{key:'accent',label:'Color de marca',type:'accent'}],
  settings: [{key:'displayPrices',label:'Mostrar precios',type:'checkbox'}],
  'business-settings': [{key:'displayPrices',label:'Mostrar precios por defecto',type:'checkbox'}],
  'schedule-settings': [{key:'timeIncrement',label:'Incremento horario (minutos)',type:'number',min:5,max:60}],
}
const singletons: Kind[] = ['business','location','theme','settings','business-settings','schedule-settings']
function readImage(file: File): Promise<string> {
  return new Promise((resolve,reject) => {
    const reader = new FileReader()
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(Error())
    reader.onerror = () => reject(Error())
    reader.readAsDataURL(file)
  })
}
function isRecord(value: unknown): value is Values {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
function entries(value: unknown): Entry[] {
  if (!Array.isArray(value)) throw Error()
  return value.map(item => {
    if (!isRecord(item) || typeof item.id !== 'string' || typeof item.revision !== 'number'
      || typeof item.active !== 'boolean' || !isRecord(item.data)) throw Error()
    return {id:item.id, revision:item.revision, active:item.active, data:item.data}
  })
}

type Props = {
  scope: string, schedule: boolean, request: (path: string, data?: object) => Promise<unknown>,
  onBranchCreated: () => void
}

export function Configuration({scope,schedule,request,onBranchCreated}: Props) {
  const [kind,setKind] = useState<Kind>('business')
  const [rows,setRows] = useState<Entry[]>()
  const [workers,setWorkers] = useState<Entry[]>([])
  const [editing,setEditing] = useState<Entry>()
  const [reload,setReload] = useState(0)
  const [busy,setBusy] = useState(false)
  const [notice,setNotice] = useState('')
  const endpoint = scope + '/configuration/' + kind
  const singleton = singletons.includes(kind)
  const current = singleton ? rows?.[0] : editing
  const supportsImage = kind === 'product' || kind === 'service' || kind === 'theme'

  useEffect(() => {
    let active = true
    Promise.all([request(endpoint), kind === 'hours' || kind === 'commission'
      ? request(scope + '/configuration/worker') : Promise.resolve([])])
      .then(([result, staff]) => {
        const list = entries(result)
        const employees = entries(staff)
        if (active) {
          setRows(list)
          setWorkers(employees.filter(entry => entry.active))
        }
      }).catch(() => { if (active) setNotice('No se pudo cargar la configuración de este local.') })
    return () => { active = false }
  },[endpoint,kind,reload,request,scope])

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const data = Object.fromEntries(fields[kind].map(field => [field.key,
      field.type === 'checkbox' ? form.has(field.key)
        : field.type === 'number' ? Number(form.get(field.key)) : String(form.get(field.key) ?? '').trim()]))
    setBusy(true)
    setNotice('')
    try {
      const file = form.get('image')
      if (supportsImage && !form.has('removeImage')) {
        const caption = String(form.get('alt') ?? '').trim()
        if (file instanceof File && file.size) {
          if (file.type !== 'image/png' || file.size > 128 * 1024 || !caption) {
            setNotice('Usa una imagen PNG de hasta 128 KB y escribe su descripción.'); return
          }
          data.image = await readImage(file)
          data.alt = caption
        } else if (typeof current?.data.image === 'string' && caption) {
          data.image = current.data.image
          data.alt = caption
        }
      }
      await request(endpoint,{id:current?.id ?? null,revision:current?.revision ?? 0,
        active:form.has('active'), reason:form.get('reason'), data})
      setEditing(undefined)
      setReload(value => value + 1)
      setNotice('Configuración guardada.')
    } catch (error) {
      setNotice(error instanceof Error && error.message === '409'
        ? 'Otro cambio actualizó el registro. Vuelve a cargar antes de guardar.' : 'No se pudo guardar. Revisa los campos y el acceso.')
    } finally { setBusy(false) }
  }

  return <div className="configuration">
    <nav aria-label="Configuración empresarial">
      <h2>Configuración</h2>
      {(Object.keys(modules) as Kind[]).filter(key => schedule || (key !== 'hours' && key !== 'schedule-settings')).map(key =>
        <button key={key} type="button" className="section-link" aria-current={key === kind ? 'page' : undefined}
          disabled={busy} onClick={() => {
            if (key === kind) return
            setKind(key); setRows(undefined); setEditing(undefined); setNotice('')
          }}>{modules[key]}</button>)}
    </nav>
    <div className="config-content">
      <h2>{modules[kind]}</h2>
      {kind === 'theme' && current && <div className="theme-preview" data-dark={current.data.dark === true}
        data-accent={String(current.data.accent ?? 'blue')}>
        <strong>{String(current.data.name)}</strong><p>{String(current.data.description)}</p>
      </div>}
      {(kind === 'service' || kind === 'product' || kind === 'theme') &&
        <a href={'/catalog/' + scope}>Abrir catálogo del local</a>}
      <p role="status">{busy ? 'Guardando…' : notice || (!rows ? 'Cargando…' : '')}</p>
      {rows && !singleton && <div className="config-list">
        {rows.map(row => <button type="button" className="section-link" key={row.id} disabled={busy}
          onClick={() => setEditing(row)}>{String(row.data.name ?? row.data.start ?? row.data.percent ?? 'Registro')}
          {row.active ? '' : ' · Inactivo'}</button>)}
        {rows.length === 0 && <p>Todavía no hay registros.</p>}
        {editing && <button type="button" className="secondary" onClick={() => setEditing(undefined)}>Nuevo registro</button>}
      </div>}
      {rows && <form key={kind + '/' + (current?.id ?? 'new') + '/' + reload} onSubmit={event => void save(event)}>
        <fieldset disabled={busy}>
          {fields[kind].map(field => <label key={field.key}>{field.label}
            {field.type === 'checkbox'
              ? <input name={field.key} type="checkbox" defaultChecked={current?.data[field.key] === true} />
              : field.type === 'worker'
                ? <select name={field.key} required defaultValue={String(current?.data[field.key] ?? '')}>
                  <option value="">Selecciona un trabajador</option>
                  {workers.map(person => <option key={person.id} value={person.id}>{String(person.data.name)}</option>)}
                </select>
                : field.type === 'accent' ? <select name={field.key} defaultValue={String(current?.data.accent ?? 'blue')}>
                  <option value="blue">Azul</option><option value="forest">Verde bosque</option><option value="plum">Ciruela</option>
                </select>
                : <input name={field.key} type={field.type ?? 'text'} required
                  defaultValue={String(current?.data[field.key] ?? (field.key === 'timeZone' ? 'America/Lima' : ''))}
                  maxLength={field.type ? undefined : field.max ?? 100}
                  min={field.min} max={field.type === 'number' ? field.max : undefined} step={field.step} />}
          </label>)}
          {supportsImage && <>
            {typeof current?.data.image === 'string' && <img className="catalog-image" src={current.data.image}
              alt={String(current.data.alt ?? '')} />}
            <label>{kind === 'theme' ? 'Logotipo' : 'Imagen'} PNG (hasta 128 KB)<input name="image" type="file" accept="image/png" /></label>
            <label>Texto alternativo de la imagen<input name="alt" maxLength={160} defaultValue={String(current?.data.alt ?? '')} /></label>
            {typeof current?.data.image === 'string' && <label><input type="checkbox" name="removeImage" /> Quitar imagen</label>}
          </>}
          <label><input type="checkbox" name="active" defaultChecked={current?.active ?? true} /> Activo</label>
          <label>Motivo del cambio<input name="reason" maxLength={160} required /></label>
          <button>Guardar {modules[kind].toLowerCase()}</button>
          <button type="button" className="secondary" onClick={() => {
            setRows(undefined); setEditing(undefined); setReload(value => value + 1)
          }}>Volver a cargar</button>
        </fieldset>
      </form>}
      {current && <details>
        <summary>Revertir la última revisión</summary>
        <form onSubmit={event => {
          event.preventDefault()
          const reason = new FormData(event.currentTarget).get('reason')
          setBusy(true)
          void request(endpoint + '/restore',{id:current.id,revision:current.revision,reason}).then(() => {
            setEditing(undefined); setReload(value => value + 1); setNotice('Reversión registrada.')
          }).catch(() => setNotice('No se pudo revertir. Comprueba la revisión y el permiso.'))
            .finally(() => setBusy(false))
        }}>
          <label>Motivo de reversión<input name="reason" maxLength={160} required /></label>
          <button className="secondary" disabled={busy}>Revertir cambio</button>
        </form>
      </details>}
      {kind === 'location' && <details>
        <summary>Registrar otra sucursal</summary>
        <form onSubmit={event => {
          event.preventDefault()
          const form = event.currentTarget
          const inputs = Object.fromEntries(new FormData(form))
          setBusy(true)
          void request(scope + '/branches',inputs).then(() => {
            form.reset(); setNotice('Sucursal registrada. Ya puedes seleccionarla.'); onBranchCreated()
          }).catch(() => setNotice('No se pudo registrar la sucursal.')).finally(() => setBusy(false))
        }}>
          <label>Nombre de la sucursal<input name="name" maxLength={100} required /></label>
          <label>Motivo del alta<input name="reason" maxLength={160} required /></label>
          <button disabled={busy}>Registrar sucursal</button>
        </form>
      </details>}
    </div>
  </div>
}
