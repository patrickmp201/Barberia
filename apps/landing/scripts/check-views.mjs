import { strict as assert } from 'node:assert'
import { createHmac } from 'node:crypto'
import { mkdir } from 'node:fs/promises'
import process from 'node:process'
import { chromium, request } from 'playwright-core'

const origin = process.env.NEXT_DEMO_URL ?? 'https://localhost:9443'
const password = process.env.NEXT_DEMO_PASSWORD
let activePassword = password
assert.ok(password, 'Falta la contraseña ficticia')
const desktop = {width:1440,height:960}
const mobile = {width:390,height:844}
const scope = side => '00000000-0000-4000-8000-00000000000' + side + '/00000000-0000-4000-8000-000000000003'
const screenshots = process.env.NEXT_DEMO_SCREENSHOTS
const browser = await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
  ? { executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE }
  : { channel:process.env.BROWSER_CHANNEL ?? 'msedge' })
const context = await browser.newContext({ignoreHTTPSErrors:true})
const page = await context.newPage()
const api = await request.newContext({baseURL:origin,ignoreHTTPSErrors:true})
const cspErrors = []
page.on('console',message => {
  if (message.type()==='error' && message.text().includes('Content Security Policy') && message.text().includes('script')) {
    cspErrors.push(message.text())
  }
})
async function csrf() {
  return {'X-CSRF':(await (await api.get('/api/security/csrf')).json()).token,Origin:origin}
}
async function capture(name) {
  await page.evaluate(() => globalThis.document.fonts.ready)
  assert.equal(await page.evaluate(() => globalThis.document.documentElement.scrollWidth), page.viewportSize().width)
  if (screenshots) await page.screenshot({path:screenshots+'/'+name+'.png',fullPage:true,animations:'disabled'})
}
function totp(secret) {
  const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
  let bits=0,value=0,bytes=[]
  for(const character of secret){value=(value<<5)|alphabet.indexOf(character);bits+=5;if(bits>=8){bytes.push((value>>>(bits-8))&255);bits-=8}}
  const counter=Buffer.alloc(8);counter.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)))
  const digest=createHmac('sha1',Buffer.from(bytes)).update(counter).digest(),offset=digest[digest.length-1]&15
  return String((digest.readUInt32BE(offset)&0x7fffffff)%1000000).padStart(6,'0')
}
try {
  if (screenshots) await mkdir(screenshots,{recursive:true})
  await page.setViewportSize(desktop)
  await page.goto(origin+'/nava-studio')
  await page.getByRole('heading',{name:'Nava Studio',exact:true}).waitFor()
  await page.getByText('Mariano Vega',{exact:true}).waitFor()
  await page.getByText('Pomada mate',{exact:true}).waitFor()
  await capture('01-nava-escritorio')
  await page.getByRole('link',{name:'Parque',exact:true}).click()
  await page.getByRole('heading',{name:'Taller Norte · Parque',exact:true}).waitFor()
  await page.setViewportSize(mobile)
  await page.goto(origin+'/barberia-sur/plaza')
  await page.getByRole('heading',{name:'Barbería Sur',exact:true}).waitFor()
  await page.getByText('Corte Plaza',{exact:true}).waitFor()
  assert.equal(await page.getByText('Pomada mate',{exact:true}).count(),0)
  assert.equal(await page.getByText('Cera Plaza',{exact:true}).count(),0)
  await page.getByRole('button',{name:'Abrir menú'}).click()
  await page.getByRole('navigation',{name:'Navegación principal'}).getByRole('link',{name:'Servicios'}).click()
  await capture('02-sur-movil')
  assert.equal((await api.get('/api/portal/nava-studio/plaza')).status(),404)
  const publicData = await api.get('/api/portal/barberia-sur')
  assert.equal(publicData.status(),200)
  assert.equal(publicData.headers()['cache-control'],'no-store')
  assert.equal((await publicData.json()).business,'Sur')
  assert.equal((await api.post('/api/security/account/recover',{headers:await csrf(),data:{email:'ana@example.invalid'}})).status(),202)
  const linkingMail = await request.newContext({baseURL:process.env.NEXT_DEMO_MAIL ?? 'http://127.0.0.1:9025'})
  try {
    const messages=(await (await linkingMail.get('/api/v1/messages')).json()).messages
    const mailBody=(await (await linkingMail.get('/api/v1/message/'+messages[0].ID)).json()).Text
    const code=typeof mailBody==='string'?mailBody.trim().match(/[A-Za-z0-9_-]{43}/)?.[0]:undefined
    assert.ok(code,'Mailpit no entregó un token de recuperación válido')
    activePassword=password+'N1!'
    const reset=await api.post('/api/security/account/reset',{headers:await csrf(),data:{email:'ana@example.invalid',code,password:activePassword}})
    assert.equal(reset.status(),204,await reset.text())
  } finally { await linkingMail.dispose() }
  await page.goto(origin+'/panel')
  await page.waitForURL('**/acceso')
  await page.getByLabel('Correo').fill('ana@example.invalid')
  await page.getByLabel('Contraseña',{exact:true}).fill(activePassword)
  await page.getByRole('button',{name:'Iniciar sesión'}).click()
  await page.waitForURL('**/panel')
  await page.getByRole('heading',{name:'Configuración empresarial'}).waitFor()
  await page.getByLabel('Negocio y sucursal').selectOption(scope(1).replace(/3$/,'4'))
  await page.getByLabel('Negocio y sucursal').selectOption(scope(1))
  await page.setViewportSize(desktop)
  await page.getByRole('heading',{name:'Configuración empresarial'}).waitFor()
  await capture('03-panel-escritorio')
  const servicesButton = page.getByRole('navigation',{name:'Configuración empresarial'})
    .getByRole('button',{name:'Servicios',exact:true})
  assert.equal(await servicesButton.count(),1)
  await servicesButton.click()
  await page.getByRole('table',{name:'Servicios'}).waitFor()
  await capture('03-panel-escritorio')
  await page.getByRole('button',{name:'Editar Corte clásico'}).click()
  await page.getByRole('dialog',{name:'Editar servicio'}).waitFor()
  await page.keyboard.press('Escape')
  await page.getByRole('dialog').waitFor({state:'hidden'})
  await page.setViewportSize(mobile)
  await capture('04-panel-movil')
  const credentials={email:'ana@example.invalid',password:activePassword}
  assert.equal((await api.post('/api/security/account/login',{data:credentials})).status(),403)
  assert.equal((await api.post('/api/security/account/login',{headers:await csrf(),data:credentials})).status(),204)
  assert.equal((await api.get('/api/security/'+scope(2)+'/configuration/service')).status(),403)
  assert.equal((await api.get('/api/security/'+scope(1)+'/configuration/service')).status(),200)
  assert.deepEqual((await (await api.get('/api/security/'+scope(1)+'/actions')).json()).features,['directory','schedule','queue'])
  const park = scope(1).replace(/3$/,'4')
  assert.deepEqual((await (await api.get('/api/security/'+park+'/actions')).json()).features,['directory'])
  const enrollment=await api.post('/api/security/mfa/enroll',{headers:await csrf(),data:{}})
  assert.equal(enrollment.status(),200)
  const secret=(await enrollment.json()).secret
  assert.equal((await api.post('/api/security/mfa/confirm',{headers:await csrf(),data:{code:totp(secret)}})).status(),204)
  assert.equal((await api.post('/api/security/account/logout',{headers:await csrf(),data:{}})).status(),204)
  assert.equal((await api.get('/api/security/contexts')).status(),401)
  assert.equal((await api.post('/api/security/account/login',{headers:await csrf(),data:credentials})).status(),202)
  assert.equal((await api.post('/api/security/account/verify',{headers:await csrf(),data:{code:totp(secret)}})).status(),204)
  assert.ok(Array.isArray(await (await api.get('/api/security/contexts')).json()))
  assert.equal((await api.post('/api/security/account/logout',{headers:await csrf(),data:{}})).status(),204)
  assert.equal((await api.post('/api/security/account/recover',{headers:await csrf(),data:{email:'sol@example.invalid'}})).status(),202)
  const mail = await request.newContext({baseURL:process.env.NEXT_DEMO_MAIL ?? 'http://127.0.0.1:9025'})
  try {
    const list = (await (await mail.get('/api/v1/messages')).json()).messages
    const body = (await (await mail.get('/api/v1/message/'+list[0].ID)).json()).Text
    const code = typeof body==='string'?body.trim().match(/[A-Za-z0-9_-]{43}/)?.[0]:undefined
    assert.ok(code,'Mailpit no entregó un token de recuperación válido')
    const replacement = {email:'sol@example.invalid',code,password:password+'Z1!'}
    const reset=await api.post('/api/security/account/reset',{headers:await csrf(),data:replacement})
    assert.equal(reset.status(),204,await reset.text())
    assert.equal((await api.post('/api/security/account/reset',{headers:await csrf(),data:replacement})).status(),400)
    assert.equal((await api.post('/api/security/account/login',{
      headers:await csrf(),data:{email:replacement.email,password:replacement.password}
    })).status(),204)
  } finally {
    await mail.dispose()
  }
  assert.deepEqual(cspErrors,[])
  console.log('PASS portal por slug, navegador, autenticación, CSRF, permisos, coberturas y cierre de sesión')
} finally {
  await api.dispose()
  await browser.close()
}
