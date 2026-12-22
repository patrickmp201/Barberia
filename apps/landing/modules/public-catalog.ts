import 'server-only'
import { Pool } from 'pg'
import { validSlug, type PublicPortal } from './portal'

let pool: Pool | undefined

export async function readPortal(site: string, branch?: string): Promise<PublicPortal | null> {
  if (!validSlug(site) || (branch !== undefined && !validSlug(branch))) return null
  if (process.env.DIRECTORY_ENABLED?.toLowerCase() === 'false') return null
  if (!process.env.PORTAL_DB_PASSWORD) throw new Error('Falta la configuración del catálogo público.')

  pool ??= new Pool({
    host: process.env.PORTAL_DB_HOST ?? '127.0.0.1',
    port: Number(process.env.PORTAL_DB_PORT ?? 5432),
    database: 'saas',
    user: 'saas_portal',
    password: process.env.PORTAL_DB_PASSWORD,
    application_name: 'public-portal',
    max: 4,
    connectionTimeoutMillis: 3000,
    statement_timeout: 3000,
  })
  const result = await pool.query<{ portal: PublicPortal | null }>(
    'SELECT public.read_portal($1, $2) AS portal', [site, branch ?? null],
  )
  return result.rows[0]?.portal ?? null
}
