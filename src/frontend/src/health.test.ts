import { afterEach, expect, it, vi } from 'vitest'
import { probe } from './health'

afterEach(() => { vi.unstubAllGlobals() })

it.each([
  [200, 'ok', 'ready'],
  [503, 'unavailable', 'unavailable'],
  [200, 'unexpected', 'offline'],
] as const)('interpreta %s %s', async (status, value, expected) => {
  vi.stubGlobal('fetch', async () => Response.json({ status: value }, { status }))
  expect(await probe('ready')).toBe(expected)
})

it('tolera un fallo de red', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error()))
  expect(await probe('live')).toBe('offline')
})
