import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { publicImage, validSlug } from '../modules/portal.ts'

test('accepts only canonical slugs', () => {
  for (const slug of ['nava-studio', 'centro', 'barberia-2']) assert.ok(validSlug(slug))
  for (const slug of ['../centro', 'Nava', 'nava--studio', 'a%2fb', '', 'a'.repeat(61)]) {
    assert.equal(validSlug(slug), false)
  }
})

test('only renders PNG uploads and local editorial photos', () => {
  assert.ok(publicImage('data:image/png;base64,AAAA'))
  for (const source of ['data:image/svg+xml;base64,AAAA', 'https://example.invalid/logo.png', '/private/logo.png']) {
    assert.equal(publicImage(source), undefined)
  }
})
