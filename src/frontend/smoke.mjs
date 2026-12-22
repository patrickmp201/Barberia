import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
import process from 'node:process'

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge' })
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 720 } })
  await page.goto(process.env.WEB_URL || 'http://127.0.0.1:8080')
  const ready = page.locator('dd[data-state=ready]')
  await ready.nth(2).waitFor()
  assert.equal(await ready.count(), 3)
  assert.ok(await page.evaluate(() => globalThis.document.body.scrollWidth <= 360))
  await page.route('**/api/health/ready', route =>
    route.fulfill({ status: 503, json: { status: 'unavailable' } }))
  await page.getByRole('button').click()
  await page.getByText('No disponible', { exact: true }).waitFor()
  await page.unroute('**/api/health/ready')
  await page.getByRole('button').click()
  await ready.nth(2).waitFor()
} finally {
  await browser.close()
}
