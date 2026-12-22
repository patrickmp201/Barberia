import { spawn } from 'node:child_process'
import { existsSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const require = createRequire(import.meta.url)
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/chromium',
].find(existsSync)
if (!executablePath) throw Error('Configura PLAYWRIGHT_CHROMIUM_EXECUTABLE.')

const url = 'http://127.0.0.1:3199'
const server = spawn(process.execPath, [require.resolve('next/dist/bin/next'), 'start', '--hostname', '127.0.0.1', '--port', '3199'], { stdio: 'inherit' })
let browser
try {
  let ready = false
  for (let attempt = 0; attempt < 60; attempt++) {
    try { ready = (await fetch(url)).ok } catch { /* Esperar el servidor local. */ }
    if (ready) break
    await new Promise(resolve => setTimeout(resolve, 500))
  }
  assert(ready, 'El servidor de prueba no respondió')
  browser = await chromium.launch({ executablePath, headless: true })
  mkdirSync('.next/view-checks', { recursive: true })
  for (const width of [360, 768, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto(url)
    await page.evaluate(() => document.fonts.ready)
    assert(await page.getByRole('heading', { name: 'Tu estilo, a tu hora.' }).isVisible())
    assert(await page.getByRole('heading', { name: 'Agenda tu visita' }).isVisible())
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, 'Desbordamiento horizontal')
    await page.screenshot({ path: '.next/view-checks/' + width + '.png', fullPage: true })
    await page.getByRole('button', { name: 'Elegir horario' }).click()
    await page.getByRole('button', { name: /03 Fecha y hora/ }).click()
    await page.getByRole('button', { name: '15:30' }).click()
    await page.getByRole('button', { name: /04 Confirmación/ }).click()
    await page.getByRole('button', { name: 'Confirmar reserva' }).click()
    await page.getByLabel('Nombre de demostración').fill('Cliente demo')
    await page.getByRole('button', { name: 'Confirmar demo' }).click()
    await page.getByRole('button', { name: 'Ver agenda de muestra' }).click()
    assert(await page.getByText('15:30 · Cliente demo').isVisible())
    await page.keyboard.press('Escape')
    assert.equal(await page.locator('dialog[open]').count(), 0)
    await page.getByRole('button', { name: /03 Fecha y hora/ }).click()
    assert(await page.getByRole('button', { name: '15:30' }).isDisabled(), 'La hora ocupada debe bloquearse en la simulación')
    await page.getByRole('button', { name: 'Acceder' }).click()
    assert(await page.getByRole('heading', { name: 'Entrar al panel' }).isVisible())
    await page.getByRole('button', { name: 'Cerrar ventana' }).click()
    await page.getByRole('button', { name: 'Evaluar estilos visuales' }).click()
    await page.getByRole('button', { name: /Contemporánea/ }).click()
    await page.getByRole('button', { name: 'Ver resultado' }).click()
    assert(await page.locator('.type-moderna').isVisible())
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
    await page.getByRole('button', { name: /Marfil editorial/ }).click()
    assert(await page.locator('.theme-ivory').isVisible())
    assert.deepEqual(errors, [])
    await page.close()
    console.log('Vista ' + width + ' px verificada')
  }
} finally {
  await browser?.close()
  server.kill()
}
