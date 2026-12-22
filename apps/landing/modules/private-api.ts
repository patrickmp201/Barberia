import 'server-only'
import { randomUUID } from 'node:crypto'
import { currentSession, contexts, resolveContext, sessionContext, scopeContext, validCsrf, csrfToken, login, verifyMfa,
  recover, resetPassword, revokeSession, enrollmentStatus, beginTotpEnrollment, confirmTotpEnrollment, disableTotp } from './private-auth'
import { transaction, scoped, databaseError } from './private-db'

const headers = { 'Cache-Control': 'no-store' }
const json = (value: unknown, status = 200) => Response.json(value, { status, headers })
const denied = () => json({ error: 'forbidden' }, 403)
const bad = () => json({ error: 'invalid_request' }, 400)
const object = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
const text = (value: unknown, max: number) => typeof value === 'string' && value.trim().length > 0 && value.length <= max && !/[\x00-\x1f\x7f]/.test(value)
const uuid = (value: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
const roles = ['owner','administrator','reception','cashier','worker']
const kinds: Record<string, string> = { business:'directory',location:'directory',worker:'directory',service:'directory',hours:'schedule',
  commission:'directory',product:'directory',theme:'directory',settings:'directory','business-settings':'directory','schedule-settings':'schedule' }
const businessKinds = new Set(['business','business-settings'])
const keysAre=(record:Record<string,unknown>,keys:string[])=>Object.keys(record).length===keys.length&&keys.every(key=>Object.hasOwn(record,key))
const validTime=(value:unknown)=>typeof value==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(value)
function validConfiguration(kind:string,data:Record<string,unknown>) {
  const name=()=>text(data.name,100), description=()=>text(data.description,500)
  const price=()=>typeof data.price==='number'&&Number.isFinite(data.price)&&data.price>=0&&data.price<=999999&&Math.round(data.price*100)===data.price*100
  const worker=()=>typeof data.workerId==='string'&&uuid(data.workerId)
  switch(kind) {
    case 'business': return keysAre(data,['name','description'])&&name()&&description()
    case 'location': return keysAre(data,['name','address','timeZone'])&&name()&&text(data.address,240)&&text(data.timeZone,64)
    case 'worker': return keysAre(data,['name','title'])&&name()&&text(data.title,100)
    case 'service': return (keysAre(data,['name','price','duration','visible'])||keysAre(data,['name','price','duration','visible','image','alt']))
      &&name()&&price()&&Number.isInteger(data.duration)&&Number(data.duration)>=5&&Number(data.duration)<=1440&&typeof data.visible==='boolean'
    case 'product': return (keysAre(data,['name','price','visible'])||keysAre(data,['name','price','visible','image','alt']))&&name()&&price()&&typeof data.visible==='boolean'
    case 'hours': return keysAre(data,['workerId','day','start','end','break'])&&worker()&&Number.isInteger(data.day)
      &&Number(data.day)>=1&&Number(data.day)<=7&&validTime(data.start)&&validTime(data.end)&&String(data.start)<String(data.end)&&typeof data.break==='boolean'
    case 'commission': return keysAre(data,['workerId','percent'])&&worker()&&typeof data.percent==='number'&&data.percent>=0&&data.percent<=100&&Math.round(data.percent*100)===data.percent*100
    case 'theme': return (keysAre(data,['name','description','dark'])||keysAre(data,['name','description','dark','accent'])||keysAre(data,['name','description','dark','accent','image','alt']))
      &&name()&&description()&&typeof data.dark==='boolean'&&(data.accent===undefined||['blue','forest','plum'].includes(String(data.accent)))
    case 'settings': case 'business-settings': return keysAre(data,['displayPrices'])&&typeof data.displayPrices==='boolean'
    case 'schedule-settings': return keysAre(data,['timeIncrement'])&&Number.isInteger(data.timeIncrement)&&Number(data.timeIncrement)>=5&&Number(data.timeIncrement)<=60
    default:return false
  }
}

async function body(request: Request): Promise<Record<string, unknown> | null> {
  try { const value: unknown = await request.json(); return object(value) ? value : null } catch { return null }
}
async function authorized(request: Request, tenantId: string, branchId: string, permission?: string) {
  const session = await sessionContext()
  if (!session) return null
  const context = await resolveContext(tenantId, branchId)
  if (!context || (permission && !context.permissions.includes(permission))) return null
  return context
}
async function platformScope(tenantId:string,branchId:string,manage=false,revert=false) {
  const session=await sessionContext()
  if(!session?.mfa) return null
  return transaction(async client=>{
    const mfa=await client.query('SELECT totp_enabled FROM node_account WHERE user_id=$1',[session.userId])
    if(!mfa.rows[0]?.totp_enabled) return null
    await client.query("SELECT set_config('app.actor',$1,true),set_config('app.tenant',$2,true),set_config('app.branch',$3,true),set_config('app.platform_mfa','true',true)",[session.userId,tenantId,branchId])
    const result=await client.query('SELECT platform_scope($1,$2,$3,$4) AS allowed',[tenantId,manage?null:branchId,manage,revert])
    return result.rows[0]?.allowed ? {userId:session.userId,tenantId,branchId,role:'platform',mfa:true,permissions:[]} : null
  })
}

export async function handlePrivate(request: Request, parts: string[]) {
  const path = parts.join('/'), method = request.method
  try {
    if (method === 'GET' && path === 'csrf') return json({ token: await csrfToken() })
    if (method !== 'GET' && !await validCsrf(request)) return json({ error: 'csrf' }, 403)
    if (method === 'POST' && path === 'account/login') {
      const input = await body(request); return input ? login(input.email,input.password,request.headers.get('x-forwarded-for') ?? 'local') : bad()
    }
    if (method === 'POST' && path === 'account/verify') {
      const input = await body(request); return input ? verifyMfa(input.code,request.headers.get('x-forwarded-for') ?? 'local') : bad()
    }
    if (method === 'POST' && path === 'account/recover') {
      const input = await body(request); return input ? recover(input.email,request.headers.get('x-forwarded-for') ?? 'local') : bad()
    }
    if (method === 'POST' && path === 'account/reset') {
      const input = await body(request); return input ? resetPassword(input.email,input.code,input.password) : bad()
    }
    if (method === 'POST' && path === 'account/logout') { await revokeSession(); return new Response(null,{status:204,headers}) }
    if (method === 'GET' && path === 'contexts') {
      const result = await contexts(); return result === null ? json({error:'unauthorized'},401) : json(result)
    }
    if(method==='GET'&&path==='platform/contexts') {
      const session=await sessionContext(); if(!session?.mfa)return denied()
      return await transaction(async client=>{
        const secured=await client.query('SELECT totp_enabled FROM node_account WHERE user_id=$1',[session.userId])
        if(!secured.rows[0]?.totp_enabled)return denied()
        await client.query("SELECT set_config('app.actor',$1,true),set_config('app.tenant','',true),set_config('app.branch','',true),set_config('app.platform_mfa','true',true)",[session.userId])
        return json((await client.query('SELECT tenant_id AS "tenantId",branch_id AS "branchId",business,location FROM platform_contexts()')).rows)
      })
    }
    if (path === 'mfa/status' && method === 'GET') {
      const result = await enrollmentStatus(); return result ? json(result) : json({error:'unauthorized'},401)
    }
    if (path === 'mfa/enroll' && method === 'POST') return beginTotpEnrollment()
    if (path === 'mfa/confirm' && method === 'POST') { const input = await body(request); return input ? confirmTotpEnrollment(input.code) : bad() }
    if (path === 'mfa/disable' && method === 'POST') { const input = await body(request); return input ? disableTotp(input.code) : bad() }
    if (method === 'GET' && path === 'registration') {
      const session = await currentSession(); if (!session) return json({error:'unauthorized'},401)
      return await transaction(async client => {
        const found = await client.query('SELECT user_id FROM node_account WHERE user_id=$1 AND totp_enabled', [session.userId])
        if (!found.rowCount) return denied()
        await client.query("SELECT set_config('app.actor',$1,true)",[session.userId])
        const allowed = await client.query('SELECT can_register_business() AS allowed')
        return json({allowed:allowed.rows[0]?.allowed === true})
      })
    }
    if (method === 'POST' && path === 'registration') {
      const input = await body(request), session = await currentSession()
      if (!input || !session?.mfa || !text(input.name,100) || !text(input.location,100) || !text(input.reason,160)) return denied()
      return await transaction(async client => {
        await client.query("SELECT set_config('app.actor',$1,true)",[session.userId])
        const found = await client.query('SELECT user_id FROM node_account WHERE user_id=$1 AND totp_enabled',[session.userId])
        if (!found.rowCount) return denied()
        const result = await client.query<{ tenant_id: string | null }>('SELECT register_business($1,$2,$3) AS tenant_id',[input.name,input.location,input.reason])
        return result.rows[0]?.tenant_id ? json({tenantId:result.rows[0].tenant_id}) : denied()
      })
    }
    const scopeMatch = path.match(/^([0-9a-f-]{36})\/([0-9a-f-]{36})\/(.+)$/i)
    if (scopeMatch && uuid(scopeMatch[1]!) && uuid(scopeMatch[2]!)) {
      const [,tenant,branch,tail] = scopeMatch
      if(tail.startsWith('platform/')) return handlePlatform(request,method,tenant!,branch!,tail)
      const context = await authorized(request,tenant!,branch!)
      if (!context) return denied()
      if (tail === 'actions' && method === 'GET') {
        const data = await scoped(context, async client => {
          const grants = await client.query(`SELECT branch_id AS "branchId",feature,effect FROM entitlement
            WHERE tenant_id=$1 AND (branch_id IS NULL OR branch_id=$2) AND starts<=now() AND ends>now()`,[tenant,branch])
          const flags = await client.query(`SELECT feature FROM feature_flag WHERE tenant_id=$1 AND (branch_id IS NULL OR branch_id=$2) AND NOT enabled`,[tenant,branch])
          const rights = grants.rows as {branchId:string|null,feature:string,effect:string}[]
          const enabled = (feature:string):boolean => {
            const local = ['schedule','queue'].includes(feature), scope = local ? branch : null
            return rights.some(row => row.branchId===scope && row.feature==='*' && row.effect==='coverage')
              && rights.some(row => (row.branchId===null || row.branchId===scope) && row.feature===feature && row.effect==='grant')
              && !rights.some(row => (row.branchId===null || row.branchId===scope) && row.feature===feature && ['exclude','disabled'].includes(row.effect))
              && !flags.rows.some(row => row.feature===feature)
              && (!['schedule','queue'].includes(feature) || enabled('directory'))
              && (feature!=='queue' || enabled('schedule'))
          }
          return ['directory','schedule','queue'].filter(feature => context.permissions.includes(`${feature}.read`) && enabled(feature))
        })
        return json({permissions:context.permissions,features:data})
      }
      if (tail === 'members' && method === 'GET') {
        if (!context.permissions.includes('members.manage')) return denied()
        return json(await scoped(context,async client => (await client.query(`SELECT u."Email" AS email,m.role,m.active,m.revision
          FROM membership m JOIN "AspNetUsers" u ON u."Id"=m.user_id WHERE m.tenant_id=$1 AND m.branch_id=$2`,[tenant,branch])).rows))
      }
      if (tail === 'members' && method === 'PUT') {
        if (!context.permissions.includes('members.manage')) return denied()
        const input=await body(request)
        if (!input || !text(input.email,254) || !roles.includes(String(input.role)) || input.role==='owner'
          || !Number.isInteger(input.revision) || Number(input.revision)<0 || typeof input.active!=='boolean' || !text(input.reason,160)) return bad()
        return await scoped(context,async client => {
          await client.query("SELECT set_config('app.reason',$1,true)",[input.reason])
          const account=await client.query('SELECT user_id FROM node_account WHERE normalized_email=$1',[String(input.email).toUpperCase()])
          const id=account.rows[0]?.user_id; if (!id || id===context.userId) return json({error:'conflict'},409)
          const saved=Number(input.revision)===0
            ? await client.query(`INSERT INTO membership(tenant_id,branch_id,user_id,role,active) VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING`,[tenant,branch,id,input.role,input.active])
            : await client.query(`UPDATE membership SET role=$4,active=$5,revision=revision+1 WHERE tenant_id=$1 AND branch_id=$2 AND user_id=$3 AND revision=$6 AND role<>'owner'`,[tenant,branch,id,input.role,input.active,input.revision])
          return saved.rowCount===1 ? new Response(null,{status:204,headers}) : json({error:'conflict'},409)
        })
      }
      if (tail === 'branches' && method === 'POST') {
        if (!context.permissions.includes('members.manage')) return denied()
        const input=await body(request); if (!input || !text(input.name,100) || !text(input.reason,160)) return bad()
        return await scoped(context,async client => {
          const result=await client.query<{branch_id:string|null}>('SELECT register_branch($1,$2,$3,$4) AS branch_id',[tenant,branch,input.name,input.reason])
          return result.rows[0]?.branch_id ? json({branchId:result.rows[0].branch_id}) : denied()
        })
      }
      const restore=tail.match(/^configuration\/([a-z-]+)\/restore$/i)
      if(restore&&method==='POST') {
        const kind=restore[1]!,capability=kinds[kind],input=await body(request)
        if(!capability)return json({error:'not_found'},404)
        if(!context.permissions.includes('configuration.revert'))return denied()
        if(!input||!uuid(String(input.id))||!Number.isInteger(input.revision)||Number(input.revision)<1||!text(input.reason,160))return bad()
        return await scoped(context,async client=>{
          const branchScope=businessKinds.has(kind)?null:branch
          const audit=await client.query(`SELECT previous,current_value FROM security_event WHERE tenant_id=$1
            AND branch_id IS NOT DISTINCT FROM $2 AND kind='business_configuration' AND current_value->>'id'=$3
            AND current_value->>'kind'=$4 ORDER BY id DESC LIMIT 100`,[tenant,branchScope,input.id,kind])
          const event=audit.rows.find(row=>Number((row.current_value as {revision:number}).revision)===Number(input.revision))
          if(!event)return json({error:'conflict'},409)
          const previous=event.previous as {active:boolean,data:unknown}|null
          const current=event.current_value as {active:boolean,data:unknown}
          await client.query("SELECT set_config('app.reason',$1,true)",[input.reason])
          const saved=await client.query(`UPDATE business_configuration SET data=$6::jsonb,active=$7,reason=$8,revision=revision+1
            WHERE tenant_id=$1 AND branch_id IS NOT DISTINCT FROM $2 AND kind=$3 AND id=$4 AND revision=$5`,
            [tenant,branchScope,kind,input.id,input.revision,JSON.stringify(previous?.data??current.data),previous?.active??false,input.reason])
          return saved.rowCount===1?new Response(null,{status:204,headers}):json({error:'conflict'},409)
        })
      }
      const config=tail.match(/^configuration\/([a-z-]+)(?:\/([a-f0-9-]+)\/history)?$/i)
      if (config) {
        const kind=config[1]!, capability=kinds[kind]
        if (!capability) return json({error:'not_found'},404)
        if (!context.permissions.includes('members.manage')) return denied()
        return await scoped(context,async client => {
          const rights=await client.query(`SELECT feature,effect,branch_id FROM entitlement WHERE tenant_id=$1 AND (branch_id IS NULL OR branch_id=$2)
            AND starts<=now() AND ends>now()`,[tenant,branch])
          if (!rights.rows.some(r=>r.feature==='*'&&r.effect==='coverage') || !rights.rows.some(r=>r.feature===capability&&r.effect==='grant')) return denied()
          const branchScope=businessKinds.has(kind)?null:branch
          const id=config[2]
          if (method==='GET' && id) return json((await client.query(`SELECT (current_value->>'revision')::int AS revision,previous::text AS previous,
            current_value::text AS current,reason,occurred FROM security_event WHERE tenant_id=$1 AND branch_id IS NOT DISTINCT FROM $2
            AND kind='business_configuration' AND current_value->>'id'=$3 AND current_value->>'kind'=$4 ORDER BY security_event.id DESC LIMIT 100`,[tenant,branchScope,id,kind])).rows)
          if (method==='GET') return json((await client.query(`SELECT id,active,revision,data FROM business_configuration WHERE tenant_id=$1
            AND branch_id IS NOT DISTINCT FROM $2 AND kind=$3 ORDER BY data->>'name',id`,[tenant,branchScope,kind])).rows)
          if (method!=='POST') return json({error:'method_not_allowed'},405)
          const input=await body(request)
          if (!input || !object(input.data) || !text(input.reason,160) || !Number.isInteger(input.revision)
            || Number(input.revision)<0 || typeof input.active!=='boolean' || (Number(input.revision)===0)!==(input.id===undefined)) return bad()
          const record=input.data
          if (!validConfiguration(kind,record)) return bad()
          if (Number(input.revision)>0 && (!uuid(String(input.id)) || (['business','business-settings'].includes(kind)&&input.id!==tenant)
            || (['location','theme','settings','schedule-settings'].includes(kind)&&input.id!==branch))) return bad()
          await client.query("SELECT set_config('app.reason',$1,true)",[input.reason])
          if (record.workerId && !uuid(String(record.workerId))) return bad()
          if (record.workerId) {
            const worker=await client.query(`SELECT id FROM business_configuration WHERE tenant_id=$1 AND branch_id=$2 AND kind='worker' AND id=$3 AND active`,[tenant,branch,record.workerId])
            if (!worker.rowCount) return bad()
          }
          if(kind==='hours'&&input.active===true) {
            const interval=await client.query(`SELECT coalesce((SELECT (data->>'timeIncrement')::int FROM business_configuration
              WHERE tenant_id=$1 AND branch_id=$2 AND kind='schedule-settings' AND active),5) AS minutes`,[tenant,branch])
            const increment=Number(interval.rows[0]?.minutes??5)
            for(const value of [record.start,record.end]) {const [hour,minute]=String(value).split(':').map(Number);if(((hour!*60+minute!)%increment)!==0)return bad()}
          }
          const entity=String(input.id ?? (['business','business-settings'].includes(kind)?tenant:['location','theme','settings','schedule-settings'].includes(kind)?branch:randomUUID()))
          const result=Number(input.revision)===0
            ? await client.query(`INSERT INTO business_configuration(tenant_id,branch_id,kind,id,data,active,reason) VALUES($1,$2,$3,$4,$5::jsonb,$6,$7) ON CONFLICT DO NOTHING`,[tenant,branchScope,kind,entity,JSON.stringify(record),input.active,input.reason])
            : await client.query(`UPDATE business_configuration SET data=$5::jsonb,active=$6,reason=$7,revision=revision+1 WHERE tenant_id=$1
              AND branch_id IS NOT DISTINCT FROM $2 AND kind=$3 AND id=$4 AND revision=$8`,[tenant,branchScope,kind,entity,JSON.stringify(record),input.active,input.reason,input.revision])
          return result.rowCount===1 ? new Response(null,{status:204,headers}) : json({error:'conflict'},409)
        })
      }
      if (tail.startsWith('publication') && !context.permissions.includes('members.manage')) return denied()
      if (tail.startsWith('publication') && method==='GET') return json(await readPublication(context))
      if (tail==='publication' && method==='PUT') {
        if (!context.permissions.includes('members.manage')) return denied()
        const input=await body(request)
        if (!input || !text(input.slug,60) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(String(input.slug)) || String(input.slug).length>60
          || !text(input.reason,160) || typeof input.published!=='boolean' || typeof input.showProducts!=='boolean'
          || !['noir','copper','ivory'].includes(String(input.palette)) || !['studio-hero','studio-services'].includes(String(input.picture))
          || !Array.isArray(input.workers) || input.workers.some(id=>!uuid(String(id)))) return bad()
        const workerIds=input.workers as string[]
        return await scoped(context,async client => {
          const rights=await client.query(`SELECT feature,effect,branch_id FROM entitlement WHERE tenant_id=$1 AND (branch_id IS NULL OR branch_id=$2)
            AND starts<=now() AND ends>now()`,[tenant,branch])
          const flags=await client.query(`SELECT feature FROM feature_flag WHERE tenant_id=$1 AND (branch_id IS NULL OR branch_id=$2) AND NOT enabled`,[tenant,branch])
          if (!rights.rows.some(r=>r.feature==='*'&&r.effect==='coverage')||!rights.rows.some(r=>r.feature==='directory'&&r.effect==='grant')
            ||rights.rows.some(r=>['exclude','disabled'].includes(String(r.effect))&&['*','directory'].includes(String(r.feature)))
            ||flags.rows.some(r=>r.feature==='directory')) return denied()
          const validWorkers=await client.query(`SELECT count(*)::int AS count FROM business_configuration
            WHERE tenant_id=$1 AND branch_id=$2 AND kind='worker' AND active AND id=ANY($3::uuid[])`,[tenant,branch,workerIds])
          if(validWorkers.rows[0]?.count!==workerIds.length) return bad()
          await client.query("SELECT set_config('app.reason',$1,true)",[input.reason])
          const site=await client.query(`INSERT INTO portal_site(tenant_id,slug,primary_branch_id) VALUES($1,$2,$3)
            ON CONFLICT(tenant_id) DO UPDATE SET slug=excluded.slug WHERE portal_site.tenant_id=$1 RETURNING tenant_id`,[tenant,input.slug,branch])
          if (!site.rowCount) return json({error:'conflict'},409)
          await client.query(`INSERT INTO portal_location(tenant_id,branch_id,slug,published,show_products,palette,picture)
            VALUES($1,$2,$3,$4,$5,$6,$7) ON CONFLICT(tenant_id,branch_id) DO UPDATE SET slug=excluded.slug,published=excluded.published,
            show_products=excluded.show_products,palette=excluded.palette,picture=excluded.picture`,[tenant,branch,input.locationSlug??input.slug,input.published,input.showProducts,input.palette,input.picture])
          await client.query('DELETE FROM portal_worker WHERE tenant_id=$1 AND branch_id=$2',[tenant,branch])
          for (const id of workerIds) await client.query('INSERT INTO portal_worker(tenant_id,branch_id,worker_id) VALUES($1,$2,$3)',[tenant,branch,id])
          return new Response(null,{status:204,headers})
        })
      }
    }
    return json({error:'not_found'},404)
  } catch (error) { return databaseError(error) }
}

async function readPublication(context: NonNullable<Awaited<ReturnType<typeof scopeContext>>>) {
  return scoped(context,async client => {
    const result=await client.query(`SELECT site.slug,site.primary_branch_id,loc.slug AS location_slug,loc.published,loc.show_products,
      loc.palette,loc.picture,loc.hours_label FROM portal_site site JOIN portal_location loc ON loc.tenant_id=site.tenant_id
      WHERE site.tenant_id=$1 AND loc.branch_id=$2`,[context.tenantId,context.branchId])
    const row=result.rows[0]; if (!row) return json({exists:false})
    const team=await client.query(`SELECT p.worker_id AS id,c.data->>'name' AS name FROM portal_worker p
      JOIN business_configuration c ON c.tenant_id=p.tenant_id AND c.branch_id=p.branch_id AND c.kind='worker' AND c.id=p.worker_id
      WHERE p.tenant_id=$1 AND p.branch_id=$2`,[context.tenantId,context.branchId])
    return json({exists:true,slug:row.slug,locationSlug:row.location_slug,published:row.published,showProducts:row.show_products,
      palette:row.palette,picture:row.picture,hours:row.hours_label,workers:team.rows.map(r=>r.id),workerOptions:team.rows})
  })
}

async function handlePlatform(request:Request,method:string,tenant:string,branch:string,tail:string) {
  const resource=tail.slice('platform/'.length)
  const context=await platformScope(tenant,branch)
  if(!context)return denied()
  return scoped(context,async client=>{
    if(resource==='history'&&method==='GET') return json((await client.query(`SELECT id,kind,current_value::text AS current,
      previous::text AS previous,reason,occurred FROM security_event WHERE tenant_id=$1 AND (branch_id IS NULL OR branch_id=$2)
      AND kind IN ('feature_flag','entitlement','platform_state') ORDER BY id DESC LIMIT 100`,[tenant,branch])).rows)
    if(resource==='state'&&method==='GET') return json((await client.query('SELECT business,active,revision FROM platform_states($1,$2)',[tenant,branch])).rows)
    if(resource==='state'&&method==='POST') {
      const input=await body(request)
      if(!input||typeof input.business!=='boolean'||typeof input.active!=='boolean'||!Number.isInteger(input.revision)
        ||Number(input.revision)<1||!text(input.reason,160))return bad()
      if(input.business){const access=await platformScope(tenant,branch,true);if(!access)return denied()}
      const changed=await client.query('SELECT switch_platform_state($1,$2,$3,$4,$5,$6) AS changed',[tenant,branch,input.business,input.active,input.revision,input.reason])
      return changed.rows[0]?.changed?new Response(null,{status:204,headers}):json({error:'conflict'},409)
    }
    if((resource==='right'||resource==='flag')&&method==='POST') {
      const input=await body(request)
      if(!input||!text(input.feature,60)||!Number.isInteger(input.revision)||Number(input.revision)<0||!text(input.reason,160)
        ||typeof input.business!=='boolean'||typeof input.revert!=='boolean')return bad()
      const target=input.business?null:branch
      const can=await client.query('SELECT platform_scope($1,$2,false,$3) AS allowed',[tenant,target,input.revert])
      if(!can.rows[0]?.allowed)return denied()
      await client.query("SELECT set_config('app.reason',$1,true)",[input.reason])
      if(resource==='flag') {
        if(!['directory','schedule','queue'].includes(String(input.feature))||typeof input.enabled!=='boolean')return bad()
        const latest=await client.query(`SELECT previous,current_value FROM security_event WHERE tenant_id=$1 AND branch_id IS NOT DISTINCT FROM $2
          AND kind='feature_flag' AND current_value->>'feature'=$3 ORDER BY id DESC LIMIT 1`,[tenant,target,input.feature])
        let enabled=input.enabled
        if(input.revert){const row=latest.rows[0];if(!row||Number((row.current_value as {revision:number}).revision)!==Number(input.revision))return json({error:'conflict'},409)
          enabled=row.previous?Boolean((row.previous as {enabled:boolean}).enabled):true}
        const result=Number(input.revision)===0
          ?await client.query('INSERT INTO feature_flag(tenant_id,branch_id,feature,enabled,reason) VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING',[tenant,target,input.feature,enabled,input.reason])
          :await client.query('UPDATE feature_flag SET enabled=$4,revision=revision+1,reason=$5 WHERE tenant_id=$1 AND branch_id IS NOT DISTINCT FROM $2 AND feature=$3 AND revision=$6',[tenant,target,input.feature,enabled,input.reason,input.revision])
        return result.rowCount===1?new Response(null,{status:204,headers}):json({error:'conflict'},409)
      }
      const feature=String(input.feature),effect=String(input.effect)
      const coverage=feature==='*'&&effect==='coverage'
      if(!coverage&&(!['directory','schedule','queue'].includes(feature)||!['grant','exclude','disabled'].includes(effect)))return bad()
      let origin=input.origin,starts=input.starts,ends=input.ends
      const latest=await client.query(`SELECT previous,current_value FROM security_event WHERE tenant_id=$1 AND branch_id IS NOT DISTINCT FROM $2
        AND kind='entitlement' AND current_value->>'feature'=$3 AND current_value->>'effect'=$4 ORDER BY id DESC LIMIT 1`,[tenant,target,feature,effect])
      if(input.revert){const row=latest.rows[0];if(!row||Number((row.current_value as {revision:number}).revision)!==Number(input.revision))return json({error:'conflict'},409)
        const previous=(row.previous??row.current_value) as {origin:string,starts:string,ends:string}
        origin=previous.origin;starts=previous.starts;ends=previous.ends}
      const begins=new Date(String(starts)),expires=new Date(String(ends))
      if(!['trial','pilot'].includes(String(origin))||!Number.isFinite(+begins)||!Number.isFinite(+expires)||begins>=expires)return bad()
      const result=Number(input.revision)===0
        ?await client.query('INSERT INTO entitlement(tenant_id,branch_id,feature,effect,origin,starts,ends,reason) VALUES($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT DO NOTHING',[tenant,target,feature,effect,origin,begins.toISOString(),expires.toISOString(),input.reason])
        :await client.query('UPDATE entitlement SET origin=$5,starts=$6,ends=$7,revision=revision+1,reason=$8 WHERE tenant_id=$1 AND branch_id IS NOT DISTINCT FROM $2 AND feature=$3 AND effect=$4 AND revision=$9',[tenant,target,feature,effect,origin,begins.toISOString(),expires.toISOString(),input.reason,input.revision])
      return result.rowCount===1?new Response(null,{status:204,headers}):json({error:'conflict'},409)
    }
    return json({error:'not_found'},404)
  })
}

export async function privateRoute(request: Request, params: Promise<{ path: string[] }>) {
  return handlePrivate(request,(await params).path)
}
