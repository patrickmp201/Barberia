import { strict as assert } from 'node:assert'
import { Buffer } from 'node:buffer'
import { createHmac } from 'node:crypto'
import process from 'node:process'
import { chromium, request } from 'playwright-core'

const root = 'https://localhost:8443'
const password = process.env.DEMO_TEST_PASSWORD
assert.ok(password)
const tenant = '00000000-0000-4000-8000-000000000001'
const center = tenant + '/00000000-0000-4000-8000-000000000003'
const park = tenant + '/00000000-0000-4000-8000-000000000004'
const other = '00000000-0000-4000-8000-000000000002/00000000-0000-4000-8000-000000000003'

const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'msedge'})
const api = await request.newContext({baseURL:root + '/api/security/',ignoreHTTPSErrors:true})
const platform = await request.newContext({baseURL:root + '/api/security/',ignoreHTTPSErrors:true})
const headers = async () => ({'X-CSRF':(await (await api.get('csrf')).json()).token})
const businessPost = async (kind,data) => api.post(center+'/configuration/'+kind,{headers:await headers(),data})
const adminPost = async (path, data) => platform.post(path,{
  headers:{'X-CSRF':(await (await platform.get('csrf')).json()).token},data
})
function authenticatorCode() {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
  const seed = process.env.DEMO_TEST_AUTHENTICATOR
  assert.ok(seed)
  const bits = [...seed].map(character => alphabet.indexOf(character).toString(2).padStart(5,'0')).join('')
  const key = Buffer.from((bits.match(/.{8}/g) ?? []).map(byte => Number.parseInt(byte,2)))
  const counter = Buffer.alloc(8)
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)))
  const digest = createHmac('sha1',key).update(counter).digest()
  const offset = digest[digest.length - 1] & 15
  return ((digest.readUInt32BE(offset) & 0x7fffffff) % 1000000).toString().padStart(6,'0')
}
try {
  assert.equal((await api.post('account/login',{headers:await headers(),data:{email:'ana@example.invalid',password}})).status(),204)
  assert.equal((await api.get(other+'/configuration/service')).status(),403)
  assert.equal((await api.get(center+'/configuration/business')).status(),200)
  assert.equal((await api.get(park+'/configuration/hours')).status(),403)
  assert.equal((await api.get('platform/contexts')).status(),403)
  const response = await api.post(center+'/configuration/service',{headers:await headers(),data:{
    revision:0,active:true,reason:'Prueba ficticia',data:{name:'Inválido',price:15,duration:-1,visible:true}
  }})
  assert.equal(response.status(),400)
  const workers = await (await api.get(center+'/configuration/worker')).json()
  const workerId = workers[0].id
  const change = {revision:0,active:true,reason:'Prueba ficticia'}
  assert.equal((await businessPost('schedule-settings',{...change,data:{timeIncrement:15}})).status(),204)
  assert.equal((await businessPost('hours',{...change,data:{workerId,day:1,start:'09:05',end:'17:00',break:false}})).status(),400)
  assert.equal((await businessPost('hours',{...change,data:{workerId,day:1,start:'09:00',end:'17:00',break:false}})).status(),204)
  assert.equal((await businessPost('hours',{...change,data:{workerId,day:1,start:'12:00',end:'13:00',break:true}})).status(),204)
  assert.equal((await businessPost('commission',{...change,data:{workerId,percent:12.5}})).status(),204)
  assert.equal((await businessPost('commission',{...change,data:{workerId,percent:101}})).status(),400)
  assert.equal((await businessPost('commission',{...change,data:{workerId:'00000000-0000-4000-8000-000000000004',percent:15}})).status(),400)
  assert.equal((await api.post(center+'/branches',{headers:await headers(),data:{name:'Mirador',reason:'Prueba ficticia'}})).status(),200)
  const image = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jPPYAAAAASUVORK5CYII='
  assert.equal((await businessPost('product',{...change,data:{name:'Producto con imagen',price:12,visible:true,image,alt:'Presentación de muestra'}})).status(),204)
  const theme = (await (await api.get(center+'/configuration/theme')).json())[0]
  assert.equal((await businessPost('theme',{...change,id:theme.id,revision:theme.revision,
    data:{name:'Taller Norte · Centro',description:'Cortes y cuidado de barba',dark:true,accent:'forest',image,alt:'Logotipo de muestra'}})).status(),204)
  assert.equal((await adminPost('account/login',{email:'plataforma@example.invalid',password})).status(),202)
  assert.equal((await platform.get('platform/contexts')).status(),401)
  assert.equal((await adminPost('account/verify',{code:authenticatorCode()})).status(),204)
  const contexts = await platform.get('platform/contexts')
  assert.equal(contexts.status(),200)
  assert.equal((await contexts.json()).length,1)
  const flag = {feature:'schedule',business:false,enabled:false,revision:0,reason:'Prueba ficticia',revert:false}
  assert.equal((await adminPost('platform/'+other+'/flag',flag)).status(),403)
  assert.equal((await adminPost('platform/'+center+'/flag',flag)).status(),204)
  assert.equal((await api.get(center+'/configuration/hours')).status(),403)
  assert.equal((await adminPost('platform/'+center+'/flag',{...flag,revision:1,revert:true})).status(),204)
  assert.equal((await adminPost('platform/'+center+'/flag',{...flag,revision:1,revert:true})).status(),409)
  assert.equal((await api.get(center+'/configuration/hours')).status(),200)
  const starts = new Date(Date.now()-60000).toISOString()
  const ends = new Date(Date.now()+3600000).toISOString()
  const right = {feature:'queue',business:false,effect:'exclude',origin:'trial',starts,ends,
    revision:0,reason:'Prueba ficticia',revert:false}
  assert.equal((await adminPost('platform/'+center+'/right',right)).status(),204)
  assert.ok(!(await (await api.get(center+'/actions')).json()).features.includes('queue'))
  assert.equal((await adminPost('platform/'+center+'/right',{...right,revision:1,revert:true})).status(),204)
  assert.ok((await (await api.get(center+'/actions')).json()).features.includes('queue'))
  const page = await browser.newPage({ignoreHTTPSErrors:true,viewport:{width:360,height:740}})
  await page.goto(root)
  await page.getByLabel('Correo').fill('ana@example.invalid')
  await page.getByLabel('Contraseña',{exact:true}).fill(password)
  await page.getByRole('button',{name:'Iniciar sesión'}).click()
  await page.waitForFunction(() => globalThis.document.querySelector('.scope-control select')?.value)
  await page.getByLabel('Negocio y sucursal').selectOption(center)
  await page.getByRole('button',{name:'Configuración',exact:true}).click()
  await page.getByRole('button',{name:'Servicios',exact:true}).click()
  await page.getByRole('button',{name:'Nuevo servicio',exact:true}).click()
  await page.getByRole('dialog',{name:'Nuevo servicio'}).waitFor()
  await page.keyboard.press('Escape')
  await page.getByRole('dialog').waitFor({state:'hidden'})
  assert.equal(await page.getByRole('button',{name:'Nuevo servicio',exact:true}).evaluate(button => button === globalThis.document.activeElement),true)
  await page.getByRole('button',{name:'Nuevo servicio',exact:true}).click()
  await page.getByLabel('Nombre',{exact:true}).fill('Corte de demostración')
  await page.getByLabel('Precio (S/)').fill('35')
  await page.getByLabel('Duración (minutos)').fill('30')
  await page.getByLabel('Visible en el catálogo').check()
  await page.getByLabel('Motivo del cambio').fill('Prueba ficticia')
  await page.getByRole('button',{name:'Guardar servicios'}).click()
  await page.getByText('Configuración guardada.').waitFor()
  assert.ok(await page.evaluate(() => globalThis.document.body.scrollWidth <= 360))
  await page.setViewportSize({width:1280,height:800})
  await page.getByRole('link',{name:'Abrir catálogo del local'}).click()
  await page.getByText('Corte de demostración',{exact:true}).waitFor()
  await page.getByAltText('Logotipo de muestra').waitFor()
  await page.getByAltText('Presentación de muestra').waitFor()
  assert.equal(await page.locator('.theme-preview').getAttribute('data-accent'),'forest')
  assert.ok(await page.evaluate(() => globalThis.document.body.scrollWidth <= 1280))
  await page.goto(root + '/catalog/' + park)
  await page.getByText('Aún no hay productos o servicios publicados.').waitFor()
  const services = await (await api.get(center+'/configuration/service')).json()
  const entry = services.find(row => row.data.name === 'Corte de demostración')
  assert.ok(entry)
  const restore = {id:entry.id,revision:entry.revision,reason:'Revertir alta ficticia'}
  assert.equal((await api.post(center+'/configuration/service/restore',{headers:await headers(),data:restore})).status(),204)
  assert.equal((await api.post(center+'/configuration/service/restore',{headers:await headers(),data:restore})).status(),409)
  const catalog = await (await api.get(root+'/api/catalog/'+center)).json()
  assert.ok(!catalog.items.some(row => row.name === 'Corte de demostración'))
  const states = await (await platform.get('platform/'+center+'/state')).json()
  const state = states.find(row => !row.business)
  assert.ok(state?.active)
  assert.equal((await adminPost('platform/'+center+'/state',{...state,active:false,reason:'Prueba ficticia'})).status(),204)
  assert.equal((await api.get(center+'/configuration/service')).status(),403)
  assert.equal((await api.get(root+'/api/catalog/'+center)).status(),404)
  assert.equal((await adminPost('platform/'+center+'/state',{...state,revision:state.revision+1,reason:'Restablecer local ficticio'})).status(),204)
  assert.equal((await api.get(center+'/configuration/service')).status(),200)
  process.stdout.write('PASS configuración, denegaciones, catálogo y navegador\n')
} finally {
  await api.dispose()
  await browser.close()
}
