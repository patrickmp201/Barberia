import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import Image from 'next/image'
import { ArrowUpRight, Building2, CalendarClock, CheckCircle2, ChevronDown, CircleAlert, CircleDollarSign, Clock3, LayoutGrid,
  MapPin, Package, Palette, Plus, Scissors, Store, Users, X } from 'lucide-react'

const modules = {
  business: 'Negocio', location: 'Sucursales', worker: 'Trabajadores', service: 'Servicios',
  hours: 'Horarios y descansos', commission: 'Comisiones', product: 'Productos',
  theme: 'Identidad visual', settings: 'Catálogo del local',
  'business-settings': 'Catálogo del negocio', 'schedule-settings': 'Ajustes de horarios'
}
type Kind = keyof typeof modules
type Values = Record<string, unknown>
type Entry = { id: string, revision: number, active: boolean, data: Values }
type Notice = { type: 'success' | 'error' | 'conflict', message: string }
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
const groups: { name: string, items: Kind[] }[] = [
  {name:'Empresa',items:['business','location','worker']},
  {name:'Oferta',items:['service','product','theme']},
  {name:'Operación',items:['hours','commission','settings','business-settings','schedule-settings']},
]
const icons = {
  business:LayoutGrid, location:MapPin, worker:Users, service:Scissors, product:Package,
  theme:Palette, hours:Clock3, commission:CircleDollarSign, settings:Store,
  'business-settings':Building2, 'schedule-settings':CalendarClock,
}
const directory = {
  worker:{item:'trabajador', subtitle:'Organiza el equipo de esta sucursal.'},
  service:{item:'servicio', subtitle:'Administra los precios, las duraciones y la visibilidad de tus servicios.'},
  product:{item:'producto', subtitle:'Gestiona los productos que ofreces en esta sucursal.'},
}
const money = new Intl.NumberFormat('es-PE',{style:'currency',currency:'PEN'})
function listDetails(kind: Kind, row: Entry, workers: Entry[]) {
  if (kind === 'worker') return [String(row.data.title ?? '')]
  if (kind === 'service' || kind === 'product') {
    const price = typeof row.data.price === 'number' ? money.format(row.data.price) : '—'
    return kind === 'service' ? [String(row.data.duration ?? '—') + ' min',price] : [price]
  }
  const person = workers.find(worker => worker.id === row.data.workerId)
  return [String(person?.data.name ?? 'Trabajador')]
}
function rowName(row: Entry) {
  if (typeof row.data.name === 'string') return row.data.name
  if (typeof row.data.start === 'string') return [row.data.start,row.data.end].join(' – ')
  return typeof row.data.percent === 'number' ? row.data.percent + ' %' : 'Registro'
}

function Editor({title,busy,onClose,children}: {title: string,busy: boolean,onClose: () => void,children: ReactNode}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current
    const trigger = document.activeElement
    if (element && !element.open) element.showModal()
    return () => {
      element?.close()
      if (trigger instanceof HTMLElement && trigger.isConnected && !trigger.matches(':disabled')) trigger.focus()
      else document.getElementById('configuration-title')?.focus()
    }
  },[])
  return <dialog ref={dialog} className="record-editor" aria-labelledby="editor-title" onCancel={event => {
    event.preventDefault()
    if (!busy) onClose()
  }}>
    <header className="editor-heading">
      <h2 id="editor-title">{title}</h2>
      <button type="button" className="icon-button" aria-label="Cerrar formulario" disabled={busy} onClick={onClose}>
        <X size={20} aria-hidden="true" />
      </button>
    </header>
    <div className="editor-body">{children}</div>
  </dialog>
}

function Feedback({notice,busy=false}: {notice?: Notice,busy?: boolean}) {
  const Icon = notice?.type === 'success' ? CheckCircle2 : CircleAlert
  return <div className="workspace-feedback" data-feedback={busy ? 'pending' : notice?.type} role="status">
    {busy ? 'Guardando…' : notice && <><Icon size={17} aria-hidden="true" />{notice.message}</>}
  </div>
}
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
  const [editor,setEditor] = useState<'record' | 'branch'>()
  const [navigationOpen,setNavigationOpen] = useState(false)
  const [loadError,setLoadError] = useState(false)
  const [reload,setReload] = useState(0)
  const [busy,setBusy] = useState(false)
  const [notice,setNotice] = useState<Notice>()
  const endpoint = scope + '/configuration/' + kind
  const singleton = singletons.includes(kind)
  const current = singleton ? rows?.[0] : editing
  const supportsImage = kind === 'product' || kind === 'service' || kind === 'theme'
  const listing = kind === 'worker' || kind === 'service' || kind === 'product' ? directory[kind] : undefined
  const detailColumns = kind === 'worker' ? ['Puesto'] : kind === 'service' ? ['Duración','Precio']
    : kind === 'product' ? ['Precio'] : ['Trabajador']
  const hasPublication = kind === 'product' || kind === 'service'

  function closeEditor() {
    setEditor(undefined)
    setEditing(undefined)
  }
  function refreshRows() {
    setRows(undefined)
    setLoadError(false)
    setReload(value => value + 1)
  }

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
      }).catch(() => { if (active) setLoadError(true) })
    return () => { active = false }
  },[endpoint,kind,reload,request,scope])

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const data = Object.fromEntries(fields[kind].map(field => [field.key,
      field.type === 'checkbox' ? form.has(field.key)
        : field.type === 'number' ? Number(form.get(field.key)) : String(form.get(field.key) ?? '').trim()]))
    setBusy(true)
    setNotice(undefined)
    try {
      const file = form.get('image')
      if (supportsImage && !form.has('removeImage')) {
        const caption = String(form.get('alt') ?? '').trim()
        if (file instanceof File && file.size) {
          if (file.type !== 'image/png' || file.size > 128 * 1024 || !caption) {
            setNotice({type:'error',message:'Usa una imagen PNG de hasta 128 KB y escribe su descripción.'}); return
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
      closeEditor()
      refreshRows()
      setNotice({type:'success',message:'Configuración guardada.'})
    } catch (error) {
      setNotice(error instanceof Error && error.message === '409'
        ? {type:'conflict',message:'Otro cambio actualizó el registro. Vuelve a cargar antes de guardar.'}
        : {type:'error',message:'No se pudo guardar. Revisa los campos y el acceso.'})
    } finally { setBusy(false) }
  }

  function openEditor(row?: Entry) {
    setNotice(undefined)
    setEditing(row)
    setEditor('record')
  }

  return <div className="configuration">
    <aside className="configuration-sidebar">
      <div className="product-identity"><span><Store size={18} aria-hidden="true" /></span>Plataforma de servicios</div>
      <button type="button" className="mobile-navigation secondary" aria-expanded={navigationOpen}
        aria-controls="configuration-navigation" onClick={() => setNavigationOpen(!navigationOpen)}>
        <LayoutGrid size={16} aria-hidden="true" /> Configuración <ChevronDown size={16} aria-hidden="true" />
      </button>
      <nav id="configuration-navigation" aria-label="Configuración empresarial" data-expanded={navigationOpen}>
        {groups.map(group => <div className="navigation-group" key={group.name}>
          <p>{group.name}</p>
          {group.items.filter(key => schedule || (key !== 'hours' && key !== 'schedule-settings')).map(key => {
            const Icon = icons[key]
            return <button key={key} type="button" className="section-link" aria-current={key === kind ? 'page' : undefined}
              disabled={busy} onClick={() => {
                setNavigationOpen(false)
                if (key === kind) return
                setKind(key); setRows(undefined); setLoadError(false); setNotice(undefined)
              }}><Icon size={16} aria-hidden="true" />{modules[key]}</button>
          })}
        </div>)}
      </nav>
    </aside>
    <div className="config-content">
      <div className="config-heading">
        <div>
          <h1 id="configuration-title" tabIndex={-1}>{kind === 'business' ? 'Configuración empresarial' : modules[kind]}</h1>
          {(listing || kind === 'business') && <p>{listing?.subtitle ?? 'Consulta y actualiza el perfil de tu negocio.'}</p>}
        </div>
        <div className="page-actions">
        {(kind === 'service' || kind === 'product' || kind === 'theme') &&
          <a className="secondary" href={'/catalog/' + scope}>Abrir catálogo del local <ArrowUpRight size={15} aria-hidden="true" /></a>}
        {kind === 'location' && <button type="button" className="secondary" onClick={() => {
          setNotice(undefined); setEditor('branch')
        }}><Plus size={16} aria-hidden="true" /> Registrar sucursal</button>}
        <button type="button" disabled={!rows} onClick={() => openEditor()}>
          {!singleton && <Plus size={17} aria-hidden="true" />}
          {singleton ? 'Editar configuración' : listing ? 'Nuevo ' + listing.item : 'Nuevo registro'}
        </button>
        </div>
      </div>
      <Feedback notice={!editor ? notice : undefined} />
      {loadError ? <div className="workspace-empty" role="alert">
        <p>No se pudo cargar la configuración de este local.</p>
        <button className="secondary" onClick={refreshRows}>Reintentar</button>
      </div> : !rows ? <div className="workspace-empty" role="status">Cargando {modules[kind].toLowerCase()}…</div>
        : !rows.length ? <div className="workspace-empty">
          <p>{singleton ? 'Esta sección aún no está configurada.' : 'Todavía no hay registros.'}</p>
          <button className="secondary" onClick={() => openEditor()}>{listing ? 'Añadir ' + listing.item : 'Configurar sección'}</button>
        </div> : singleton && current ? <>
          {kind === 'theme' && <div className="theme-preview" data-dark={current.data.dark === true}
            data-accent={String(current.data.accent ?? 'blue')}>
            <strong>{String(current.data.name)}</strong><p>{String(current.data.description)}</p>
          </div>}
          <dl className="profile-details">
            {fields[kind].map(field => <div key={field.key}><dt>{field.label}</dt><dd>{
              typeof current.data[field.key] === 'boolean' ? current.data[field.key] ? 'Sí' : 'No'
                : String(current.data[field.key] ?? '—')
            }</dd></div>)}
          </dl>
        </> : <div className="table-surface">
          <table className="records-table" aria-label={modules[kind]}>
            <thead><tr><th scope="col">{listing ? 'Nombre' : 'Registro'}</th>
              {detailColumns.map(column => <th scope="col" className="table-detail" key={column}>{column}</th>)}
              {hasPublication && <th scope="col" className="table-detail">Catálogo</th>}
              <th scope="col">Estado</th><th scope="col"><span className="sr-only">Acciones</span></th></tr></thead>
            <tbody>{rows.map(row => {
              const details = listDetails(kind,row,workers)
              return <tr key={row.id}><th scope="row"><div className="record-title">
                {kind === 'worker' && <span className="record-avatar" aria-hidden="true">{
                  rowName(row).split(/\s+/).slice(0,2).map(part => part[0]).join('').toLocaleUpperCase()
                }</span>}
                <div>{rowName(row)}
                  <span className="mobile-record-detail">{details.join(' · ')}{
                    hasPublication ? row.active && row.data.visible ? ' · Visible' : ' · Oculto' : ''
                  }</span>
                </div>
              </div></th>
              {details.map((detail,index) => <td className="table-detail" key={detailColumns[index]}>{detail}</td>)}
              {hasPublication && <td className="table-detail">{row.active && row.data.visible ? 'Visible' : 'Oculto'}</td>}
              <td><span className="record-status" data-active={row.active}>{row.active ? 'Activo' : 'Inactivo'}</span></td>
              <td className="row-action"><button type="button" className="secondary" aria-label={'Editar ' + rowName(row)}
                onClick={() => openEditor(row)}>Editar</button></td>
              </tr>
            })}</tbody>
          </table>
        </div>}
      {editor === 'record' && <Editor title={current ? 'Editar ' + (listing?.item ?? modules[kind].toLowerCase())
        : listing ? 'Nuevo ' + listing.item : 'Configurar ' + modules[kind].toLowerCase()} busy={busy} onClose={closeEditor}>
      <Feedback busy={busy} notice={notice} />
      {notice?.type === 'conflict' && <button className="secondary" onClick={() => {
        closeEditor(); refreshRows(); setNotice(undefined)
      }}>Volver a cargar</button>}
      <form key={kind + '/' + (current?.id ?? 'new') + '/' + reload} onSubmit={event => void save(event)}>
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
            {typeof current?.data.image === 'string' && <Image className="catalog-image" src={current.data.image}
              width={200} height={200} unoptimized alt={String(current.data.alt ?? '')} />}
            <label>{kind === 'theme' ? 'Logotipo' : 'Imagen'} PNG (hasta 128 KB)<input name="image" type="file" accept="image/png" /></label>
            <label>Texto alternativo de la imagen<input name="alt" maxLength={160} defaultValue={String(current?.data.alt ?? '')} /></label>
            {typeof current?.data.image === 'string' && <label><input type="checkbox" name="removeImage" /> Quitar imagen</label>}
          </>}
          <label><input type="checkbox" name="active" defaultChecked={current?.active ?? true} /> Activo</label>
          <label>Motivo del cambio<input name="reason" maxLength={160} required /></label>
          <div className="editor-actions">
            <button type="button" className="secondary" onClick={closeEditor}>Cancelar</button>
            <button>Guardar {modules[kind].toLowerCase()}</button>
          </div>
        </fieldset>
      </form>
      {current && <details>
        <summary>Revertir la última revisión</summary>
        <form onSubmit={event => {
          event.preventDefault()
          const reason = new FormData(event.currentTarget).get('reason')
          setBusy(true)
          void request(endpoint + '/restore',{id:current.id,revision:current.revision,reason}).then(() => {
            closeEditor(); refreshRows(); setNotice({type:'success',message:'Reversión registrada.'})
          }).catch(() => setNotice({type:'error',message:'No se pudo revertir. Comprueba la revisión y el permiso.'}))
            .finally(() => setBusy(false))
        }}>
          <label>Motivo de reversión<input name="reason" maxLength={160} required /></label>
          <button className="secondary" disabled={busy}>Revertir cambio</button>
        </form>
      </details>}
      </Editor>}
      {editor === 'branch' && <Editor title="Registrar sucursal" busy={busy} onClose={closeEditor}>
        <Feedback busy={busy} notice={notice} />
        <form onSubmit={event => {
          event.preventDefault()
          const inputs = Object.fromEntries(new FormData(event.currentTarget))
          setNotice(undefined)
          setBusy(true)
          void request(scope + '/branches',inputs).then(() => {
            closeEditor(); setNotice({type:'success',message:'Sucursal registrada. Ya puedes seleccionarla.'}); onBranchCreated()
          }).catch(() => setNotice({type:'error',message:'No se pudo registrar la sucursal.'})).finally(() => setBusy(false))
        }}>
          <label>Nombre de la sucursal<input name="name" maxLength={100} required /></label>
          <label>Motivo del alta<input name="reason" maxLength={160} required /></label>
          <div className="editor-actions">
            <button type="button" className="secondary" disabled={busy} onClick={closeEditor}>Cancelar</button>
            <button disabled={busy}>Registrar sucursal</button>
          </div>
        </form>
      </Editor>}
    </div>
  </div>
}
