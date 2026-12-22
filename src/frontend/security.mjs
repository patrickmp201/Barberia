import { chromium, request } from 'playwright-core'
import { strict as assert } from 'node:assert'
import { randomBytes } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import process from 'node:process'

const scope = (t,b) => '00000000-0000-4000-8000-00000000000' + t + '/00000000-0000-4000-8000-00000000000' + (b+2)
const project = process.argv[2]
assert.match(project, /^phase2[a-z0-9]+$/)
function execute(args, input) {
  return execFileSync('docker', ['compose', '-p', project, 'exec', '-T', ...args],
    { input, encoding: 'utf8' })
}
const sql = input => execute(['postgres', 'psql', '-XAtq', '-v', 'ON_ERROR_STOP=1', '-U', 'postgres', '-d', 'saas'], input)
const password = randomBytes(24).toString('hex') + 'Aa1!'
const email = name => name + '@example.invalid'
for (const name of ['ana', 'leo', 'sol']) {
  execute(['api', 'dotnet', 'SaaS.Api.dll', '--provision', email(name)], password + '\n')
}
for (const file of ['tenant-integrity', 'business-rls', 'fixtures', 'rls']) sql(readFileSync('tests/Integration/' + file + '.sql'))

const client = () => request.newContext({baseURL:'https://localhost:8443/api/security/', ignoreHTTPSErrors:true})
async function send(api, path, status, data, method = data ? 'POST' : 'GET') {
  const headers = {}
  if (data) headers['X-CSRF'] = (await (await api.get('csrf')).json()).token
  const response = await api.fetch(path, {method, headers, data, maxRedirects:0})
  assert.equal(response.status(), status, path + ' returned ' + response.status())
  if (status === 200) return response.json()
}
const login = (api, name, pass = password) => send(api, 'account/login', 204, {email:email(name),password:pass})
const ana = await client()
const leo = await client()
const sol = await client()
await send(ana, 'contexts', 401)
assert.equal((await ana.post('account/login', {data:{email:email('ana'),password}})).status(),400)
await login(ana,'ana')
await login(leo,'leo')
await login(sol,'sol')
assert.equal((await send(ana,'contexts',200)).length,2)
assert.deepEqual((await send(ana,scope(1,1)+'/actions',200)).features,['directory','schedule','queue'])
assert.deepEqual((await send(ana,scope(1,2)+'/actions',200)).features,['directory'])
assert.deepEqual((await send(sol,scope(2,1)+'/actions',200)).features,['directory'])
assert.deepEqual((await send(leo,scope(1,1)+'/actions',200)).features,['schedule'])
await send(leo,scope(1,2)+'/actions',403)
await send(ana,scope(2,1)+'/actions',403)
await send(sol,scope(1,1)+'/members',403)
await send(leo,scope(1,1)+'/members',403)
assert.equal((await send(ana,scope(1,1)+'/members',200)).length,2)
for (const kind of ['business','location','worker','service','hours','commission','product','theme','settings']) {
  await send(leo,scope(1,1)+'/configuration/'+kind,403)
  await send(ana,scope(2,1)+'/configuration/'+kind,403)
}
await send(ana,scope(1,2)+'/configuration/hours',403)
await send(ana,scope(1,1)+'/configuration/service',400,{
  revision:0,active:true,reason:'Prueba',data:{name:'Inválido',price:10,duration:-5,visible:true}
})
await send(ana,'platform/contexts',403)
const change = {email:email('leo'),role:'worker',active:false,revision:1,reason:'Prueba'}
await send(leo,scope(1,1)+'/members',403,change,'PUT')
await send(ana,scope(2,1)+'/members',403,change,'PUT')
await send(ana,scope(1,1)+'/members',400,{...change,role:'owner'},'PUT')
await send(ana,scope(1,1)+'/members',204,change,'PUT')
await send(ana,scope(1,1)+'/members',409,change,'PUT')
await send(leo,scope(1,1)+'/actions',403)
await send(ana,scope(1,2)+'/members',204,{...change,active:true,revision:0},'PUT')
await send(leo,scope(1,2)+'/actions',200)
assert.equal(sql("select count(*) from security_event where reason='Prueba' and tenant_id='00000000-0000-4000-8000-000000000001' and actor=(select \"Id\" from \"AspNetUsers\" where \"Email\"='ana@example.invalid');").trim(),'2')
const replay = await request.newContext({baseURL:'https://localhost:8443/api/security/',ignoreHTTPSErrors:true,storageState:await ana.storageState()})
const browser = await chromium.launch({ channel:process.env.BROWSER_CHANNEL || "msedge" })
try {
  const page = await browser.newPage({ignoreHTTPSErrors:true,viewport:{width:360,height:720}})
  await page.goto("https://localhost:8443")
  await page.getByLabel("Correo").fill(email("ana"))
  await page.getByLabel("Contraseña",{exact:true}).fill(password)
  await page.getByRole("button",{name:"Iniciar sesión"}).click()
  const selector = page.getByLabel("Negocio y sucursal")
  await selector.selectOption(scope(1,1))
  await page.getByText("Directorio · Agenda · Cola",{exact:true}).waitFor()
  await selector.selectOption(scope(1,2))
  await page.getByText("Directorio",{exact:true}).waitFor()
  assert.ok(await page.evaluate(() => globalThis.document.body.scrollWidth <= 360))
  await page.getByText("Administrar accesos").click()
  await page.getByText(/leo@example.invalid/).waitFor()
  await selector.selectOption(scope(1,1))
  await page.getByRole('button',{name:'Configuración',exact:true}).click()
  await page.getByRole('button',{name:'Servicios',exact:true}).click()
  await page.getByRole('button',{name:'Nuevo servicio',exact:true}).click()
  await page.getByLabel('Nombre',{exact:true}).fill('Corte clásico')
  await page.getByLabel('Precio (S/)').fill('35')
  await page.getByLabel('Duración (minutos)').fill('30')
  await page.getByLabel('Visible en el catálogo').check()
  await page.getByLabel('Motivo del cambio').fill('Precio ficticio')
  await page.getByRole('button',{name:'Guardar servicios'}).click()
  await page.getByText('Configuración guardada.').waitFor()
  await page.getByRole('link',{name:'Abrir catálogo del local'}).click()
  await page.getByText('Corte clásico',{exact:true}).waitFor()
} finally {await browser.close()}
await send(ana,'account/logout',204,{})
await send(replay,'contexts',401)
await send(ana,'account/recover',202,{email:email('sol')})
const mail = await request.newContext({baseURL:'http://127.0.0.1:8025/api/v1/'})
const id = (await (await mail.get('messages')).json()).messages[0].ID
const code = (await (await mail.get('message/' + id)).json()).Text.trim()
const reset = {email:email('sol'),code,password:password+'B'}
await send(ana,'account/reset',204,reset)
await send(ana,'account/reset',400,reset)
await send(sol,'contexts',401)
await login(ana,'sol',reset.password)
for (const api of [ana,leo,sol,replay,mail]) await api.dispose()
process.stdout.write('PASS Identity, recovery, memberships, RLS, audit and features\n')
const enrollment = execute(['api','dotnet','SaaS.Api.dll','--provision-platform',email('plataforma')],password+'\n')
const authenticator = enrollment.split(/\r?\n/).find(line => /^[A-Z2-7]{20,}$/.test(line))
assert.ok(authenticator)
sql(readFileSync('tests/Integration/demo-business.sql'))
execFileSync(process.execPath,['src/frontend/business.mjs'],{
  stdio:'inherit',env:{...process.env,DEMO_TEST_PASSWORD:password,DEMO_TEST_AUTHENTICATOR:authenticator}
})
