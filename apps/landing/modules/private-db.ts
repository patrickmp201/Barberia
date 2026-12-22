import 'server-only'
import { Pool, type PoolClient } from 'pg'

let pool: Pool | undefined

function database() {
  const password = process.env.NODE_DB_PASSWORD
  if (!password) throw new Error('Falta la configuración privada de PostgreSQL.')
  pool ??= new Pool({
    host: process.env.PORTAL_DB_HOST ?? '127.0.0.1', port: Number(process.env.PORTAL_DB_PORT ?? 5432),
    database: 'saas', user: 'saas_node', password, application_name: 'next-private', max: 8,
    connectionTimeoutMillis: 3000, statement_timeout: 5000, idleTimeoutMillis: 10000,
  })
  return pool
}

export async function transaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await database().connect()
  try {
    await client.query('BEGIN')
    const result = await work(client)
    await client.query('COMMIT')
    return result
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally { client.release() }
}

export type ScopeContext = { userId: string, tenantId: string, branchId: string, role: string, mfa: boolean }

export async function scoped<T>(context: ScopeContext, work: (client: PoolClient) => Promise<T>): Promise<T> {
  return transaction(async client => {
    await client.query("SELECT set_config('app.actor',$1,true),set_config('app.tenant',$2,true),set_config('app.branch',$3,true),set_config('app.platform_mfa',$4,true)",
      [context.userId, context.tenantId, context.branchId, String(context.mfa)])
    return work(client)
  })
}

export function databaseError(error: unknown) {
  if (error instanceof Error && 'code' in error && error.code === '23505') return Response.json({ error: 'conflict' }, { status: 409 })
  return Response.json({ error: 'unavailable' }, { status: 503, headers: { 'Cache-Control': 'no-store' } })
}
