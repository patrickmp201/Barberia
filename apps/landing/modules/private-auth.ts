import 'server-only'
import { cookies } from 'next/headers'
import { createHash, createHmac, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto'
import { transaction, scoped, type ScopeContext } from './private-db'

const sessionCookie = '__Host-node-session'
const csrfCookie = '__Host-node-csrf'
const sessionSeconds = 30 * 60
const noStore = { 'Cache-Control': 'no-store' }
const permissions: Record<string, string[]> = {
  owner: ['members.manage','configuration.revert','directory.read','schedule.read','queue.read'],
  administrator: ['directory.read','schedule.read','queue.read'], reception: ['schedule.read','queue.read'],
  cashier: ['directory.read'], worker: ['schedule.read'],
}

const digest = (value: string) => createHash('sha256').update(value).digest()
function validEmail(email: unknown): email is string {
  return typeof email === 'string' && email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}
function passwordValid(password: unknown): password is string {
  return typeof password === 'string' && password.length >= 12 && password.length <= 256
    && /[a-z]/.test(password) && /[A-Z]/.test(password) && /\d/.test(password) && /[^A-Za-z\d]/.test(password)
}
async function passwordHash(password: string, salt: Buffer) {
  return Buffer.from(await new Promise<Buffer>((resolve,reject)=>scryptCallback(password,salt,64,{N:32768,r:8,p:1,maxmem:64*1024*1024},(error,key)=>error?reject(error):resolve(key))))
}
function base32(bytes: Buffer) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
  let bits = 0, value = 0, output = ''
  for (const byte of bytes) {
    value = (value << 8) | byte; bits += 8
    while (bits >= 5) { output += alphabet[(value >>> (bits - 5)) & 31]; bits -= 5 }
  }
  if (bits) output += alphabet[(value << (5 - bits)) & 31]
  return output
}
function totp(secret: Buffer, counter: number) {
  const message = Buffer.alloc(8); message.writeBigUInt64BE(BigInt(counter))
  const value = createHmac('sha1', secret).update(message).digest()
  const offset = value[value.length - 1]! & 15
  return String((value.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, '0')
}
function verifyTotp(secret: Buffer, code: unknown) {
  if (typeof code !== 'string' || !/^\d{6}$/.test(code)) return false
  const now = Math.floor(Date.now() / 30_000)
  return [-1,0,1].some(offset => timingSafeEqual(Buffer.from(totp(secret, now + offset)), Buffer.from(code)))
}

async function rateAllowed(client: Parameters<Parameters<typeof transaction>[0]>[0], key: string) {
  const result = await client.query<{ allowed: boolean }>(`INSERT INTO node_rate_limit(bucket,attempts,window_started)
    VALUES($1,1,now()) ON CONFLICT(bucket) DO UPDATE SET
    attempts=CASE WHEN node_rate_limit.window_started < now()-interval '1 minute' THEN 1 ELSE node_rate_limit.attempts+1 END,
    window_started=CASE WHEN node_rate_limit.window_started < now()-interval '1 minute' THEN now() ELSE node_rate_limit.window_started END
    RETURNING attempts <= 10 AS allowed`, [key])
  return result.rows[0]?.allowed === true
}

export async function csrfToken() {
  const jar = await cookies(); let token = jar.get(csrfCookie)?.value
  if (!token) {
    token = randomBytes(32).toString('base64url')
    jar.set(csrfCookie, token, { httpOnly: true, secure: true, sameSite: 'strict', path: '/', maxAge: sessionSeconds })
  }
  return token
}
export async function validCsrf(request: Request) {
  const jar = await cookies(), cookie = jar.get(csrfCookie)?.value, header = request.headers.get('x-csrf')
  const host=request.headers.get('x-forwarded-host')??request.headers.get('host')
  const protocol=request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim()??new URL(request.url).protocol.replace(':','')
  const expectedOrigin=host?`${protocol}://${host}`:new URL(request.url).origin
  const origin=request.headers.get('origin')
  return Boolean(cookie && header && cookie.length === header.length
    && timingSafeEqual(Buffer.from(cookie), Buffer.from(header))
    && origin === expectedOrigin)
}

export async function currentSession() {
  const token = (await cookies()).get(sessionCookie)?.value
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null
  return transaction(async client => {
    const result = await client.query<{ user_id: string, mfa_verified: boolean }>(`SELECT user_id,mfa_verified FROM node_session
      WHERE id_hash=$1 AND expires_at>now()`, [digest(token)])
    const session = result.rows[0]
    return session ? { userId: session.user_id, mfa: session.mfa_verified } : null
  })
}

export async function revokeSession() {
  const jar = await cookies(), token = jar.get(sessionCookie)?.value
  if (token && /^[A-Za-z0-9_-]{43}$/.test(token)) await transaction(async client => {
    await client.query('DELETE FROM node_session WHERE id_hash=$1', [digest(token)])
  })
  jar.delete(sessionCookie); jar.delete(csrfCookie)
}

export async function login(email: unknown, password: unknown, requestKey: string) {
  if (!validEmail(email) || typeof password !== 'string' || password.length > 256) return Response.json({ error: 'invalid_credentials' }, { status: 401, headers: noStore })
  const outcome = await transaction(async client => {
    if (!await rateAllowed(client, `login:${digest(requestKey).toString('hex')}`)) return { status: 429 as const }
    const result = await client.query<{ user_id: string, email_confirmed: boolean, password_salt: Buffer | null,
      password_hash: Buffer | null, totp_secret: Buffer | null, totp_enabled: boolean, locked_until: Date | null }>(`SELECT a.* FROM node_account a
      WHERE normalized_email=$1`, [email.toUpperCase()])
    const account = result.rows[0]
    if (!account || !account.password_salt || !account.password_hash || !account.email_confirmed
      || (account.locked_until && account.locked_until > new Date())) return { status: 401 as const }
    const actual = await passwordHash(password, account.password_salt)
    if (actual.length !== account.password_hash.length || !timingSafeEqual(actual, account.password_hash)) {
      await client.query(`UPDATE node_account SET failed_attempts=failed_attempts+1,
        locked_until=CASE WHEN failed_attempts+1>=5 THEN now()+interval '15 minutes' ELSE locked_until END WHERE user_id=$1`, [account.user_id])
      return { status: 401 as const }
    }
    await client.query('UPDATE node_account SET failed_attempts=0,locked_until=NULL WHERE user_id=$1', [account.user_id])
    return { status: account.totp_enabled ? 202 as const : 204 as const, userId: account.user_id,
      mfa: false, needsMfa: account.totp_enabled, secret: account.totp_secret }
  })
  if (outcome.status !== 204) {
    if (outcome.status === 202) {
      const jar = await cookies(), challenge = randomBytes(32).toString('base64url')
      await transaction(client => client.query('INSERT INTO node_session(id_hash,user_id,mfa_verified,expires_at) VALUES($1,$2,false,now()+interval \'5 minutes\')', [digest(challenge), outcome.userId]))
      jar.set(sessionCookie, challenge, { httpOnly: true, secure: true, sameSite: 'strict', path: '/', maxAge: 300 })
      return Response.json({ mfaRequired: true }, { status: 202, headers: noStore })
    }
    return Response.json({ error: outcome.status === 429 ? 'rate_limited' : 'invalid_credentials' }, { status: outcome.status, headers: noStore })
  }
  await issueSession(outcome.userId, false)
  return new Response(null, { status: 204, headers: noStore })
}

async function issueSession(userId: string, mfa: boolean) {
  const token = randomBytes(32).toString('base64url')
  await transaction(client => client.query('INSERT INTO node_session(id_hash,user_id,mfa_verified,expires_at) VALUES($1,$2,$3,now()+interval \'30 minutes\')', [digest(token), userId, mfa]))
  const jar = await cookies()
  jar.set(sessionCookie, token, { httpOnly: true, secure: true, sameSite: 'strict', path: '/', maxAge: sessionSeconds })
}

export async function verifyMfa(code: unknown, requestKey: string) {
  const token = (await cookies()).get(sessionCookie)?.value
  if (!token) return Response.json({ error: 'invalid_credentials' }, { status: 401, headers: noStore })
  const result = await transaction(async client => {
    if (!await rateAllowed(client, `mfa:${digest(requestKey).toString('hex')}`)) return null
    const rows = await client.query<{ user_id: string, totp_secret: Buffer | null }>(`SELECT s.user_id,a.totp_secret
      FROM node_session s JOIN node_account a USING(user_id)
      WHERE s.id_hash=$1 AND s.expires_at>now() AND NOT s.mfa_verified AND a.totp_enabled`, [digest(token)])
    const row = rows.rows[0]
    if (!row?.totp_secret || !verifyTotp(row.totp_secret, code)) return null
    await client.query('UPDATE node_session SET mfa_verified=true,expires_at=now()+interval \'30 minutes\' WHERE id_hash=$1', [digest(token)])
    return row.user_id
  })
  if (!result) return Response.json({ error: 'invalid_credentials' }, { status: 401, headers: noStore })
  const jar = await cookies(), challenge = jar.get(sessionCookie)?.value
  const fresh = randomBytes(32).toString('base64url')
  await transaction(async client => {
    await client.query('DELETE FROM node_session WHERE id_hash=$1',[digest(challenge!)])
    await client.query("INSERT INTO node_session(id_hash,user_id,mfa_verified,expires_at) VALUES($1,$2,true,now()+interval '30 minutes')",[digest(fresh),result])
  })
  jar.set(sessionCookie, fresh, { httpOnly: true, secure: true, sameSite: 'strict', path: '/', maxAge: sessionSeconds })
  return new Response(null, { status: 204, headers: noStore })
}

export async function recover(email: unknown, requestKey: string) {
  if (!validEmail(email)) return Response.json({ error: 'invalid_email' }, { status: 400, headers: noStore })
  const token = randomBytes(32).toString('base64url')
  const created = await transaction(async client => {
    if (!await rateAllowed(client, `recovery:${digest(requestKey).toString('hex')}`)) return false
    const result = await client.query<{ user_id: string }>(`SELECT u."Id" AS user_id FROM "AspNetUsers" u
      WHERE u."NormalizedEmail"=$1 AND u."EmailConfirmed"`, [email.toUpperCase()])
    const userId = result.rows[0]?.user_id
    if (!userId) return true
    await client.query(`INSERT INTO node_account(user_id,normalized_email,email_confirmed) VALUES($1,$2,true)
      ON CONFLICT(user_id) DO NOTHING`,[userId,email.toUpperCase()])
    const account=await client.query('SELECT normalized_email FROM node_account WHERE user_id=$1',[userId])
    if (account.rows[0]?.normalized_email!==email.toUpperCase()) return true
    await client.query('INSERT INTO node_recovery(token_hash,user_id,expires_at) VALUES($1,$2,now()+interval \'15 minutes\')', [digest(token), userId])
    return true
  })
  if (!created) return Response.json({ error: 'rate_limited' }, { status: 429, headers: noStore })
  const result = await transaction(client => client.query<{ email: string | null }>(`SELECT "Email" AS email FROM "AspNetUsers"
    WHERE "NormalizedEmail"=$1 AND "EmailConfirmed"`, [email.toUpperCase()]))
  if (result.rows[0]?.email) {
    await sendRecoveryMail(result.rows[0].email, token).catch(() => undefined)
  }
  return new Response(null, { status: 202, headers: noStore })
}

export async function resetPassword(email: unknown, token: unknown, password: unknown) {
  if (!validEmail(email) || typeof token !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(token) || !passwordValid(password))
    return Response.json({ error: 'invalid_request' }, { status: 400, headers: noStore })
  const salt = randomBytes(16), hash = await passwordHash(password, salt)
  const changed = await transaction(async client => {
    const result = await client.query<{ user_id: string }>(`UPDATE node_recovery r SET used_at=now()
      FROM node_account a,"AspNetUsers" u WHERE r.token_hash=$1 AND r.used_at IS NULL AND r.expires_at>now()
      AND a.user_id=r.user_id AND u."Id"=a.user_id AND a.normalized_email=$2 AND u."EmailConfirmed"
      RETURNING r.user_id`, [digest(token), email.toUpperCase()])
    const row = result.rows[0]
    if (!row) return false
    await client.query(`UPDATE node_account SET password_salt=$2,password_hash=$3,credential_revision=credential_revision+1
      WHERE user_id=$1`, [row.user_id, salt, hash])
    await client.query('DELETE FROM node_session WHERE user_id=$1', [row.user_id])
    return true
  })
  return new Response(null, { status: changed ? 204 : 400, headers: noStore })
}

export async function resolveContext(tenantId: string, branchId: string) {
  const session = await currentSession()
  if (!session || !/^[0-9a-f-]{36}$/i.test(tenantId) || !/^[0-9a-f-]{36}$/i.test(branchId)) return null
  return scoped({ userId: session.userId, tenantId, branchId, mfa: session.mfa, role: '' }, async client => {
    const account=await client.query('SELECT totp_enabled FROM node_account WHERE user_id=$1',[session.userId])
    if (account.rows[0]?.totp_enabled && !session.mfa) return null
    const result = await client.query<{ role: string }>('SELECT role FROM membership WHERE tenant_id=$1 AND branch_id=$2 AND user_id=$3 AND active', [tenantId, branchId, session.userId])
    const role = result.rows[0]?.role
    return role && permissions[role] ? { ...session, tenantId, branchId, role, permissions: permissions[role]! } : null
  })
}

export async function contexts() {
  const session = await currentSession()
  if (!session) return null
  return scoped({ ...session, tenantId: '', branchId: '', role: '' }, async client => {
    const account=await client.query('SELECT totp_enabled FROM node_account WHERE user_id=$1',[session.userId])
    if (account.rows[0]?.totp_enabled && !session.mfa) return null
    const result = await client.query('SELECT tenant_id AS "tenantId",branch_id AS "branchId",business,location,role FROM contexts()')
    return result.rows
  })
}

export async function enrollmentStatus() {
  const session = await currentSession(); if (!session) return null
  return transaction(async client => {
    const row = await client.query<{ enabled: boolean }>(`INSERT INTO node_account(user_id,normalized_email,email_confirmed)
      SELECT "Id","NormalizedEmail","EmailConfirmed" FROM "AspNetUsers" WHERE "Id"=$1
      ON CONFLICT(user_id) DO UPDATE SET email_confirmed=node_account.email_confirmed OR excluded.email_confirmed
      RETURNING totp_enabled AS enabled`, [session.userId])
    return { enabled: row.rows[0]?.enabled ?? false }
  })
}

export async function beginTotpEnrollment() {
  const session = await currentSession(); if (!session) return Response.json({ error: 'unauthorized' }, { status: 401, headers: noStore })
  const secret = randomBytes(20), encoded = base32(secret)
  await transaction(async client => {
    await client.query(`INSERT INTO node_account(user_id,normalized_email,email_confirmed) SELECT "Id","NormalizedEmail","EmailConfirmed"
      FROM "AspNetUsers" WHERE "Id"=$1 ON CONFLICT(user_id) DO NOTHING`,[session.userId])
    await client.query('UPDATE node_account SET totp_secret=$2,totp_enabled=false WHERE user_id=$1', [session.userId, secret])
  })
  return Response.json({ secret: encoded }, { headers: noStore })
}

export async function confirmTotpEnrollment(code: unknown) {
  const session = await currentSession(); if (!session) return Response.json({ error: 'unauthorized' }, { status: 401, headers: noStore })
  const enabled = await transaction(async client => {
    const result = await client.query<{ totp_secret: Buffer | null }>('SELECT totp_secret FROM node_account WHERE user_id=$1 FOR UPDATE', [session.userId])
    const secret = result.rows[0]?.totp_secret
    if (!secret || !verifyTotp(secret, code)) return false
    await client.query('UPDATE node_account SET totp_enabled=true WHERE user_id=$1', [session.userId])
    await client.query('UPDATE node_session SET mfa_verified=true WHERE id_hash=$1', [digest((await cookies()).get(sessionCookie)!.value)])
    return true
  })
  return new Response(null, { status: enabled ? 204 : 400, headers: noStore })
}

export async function disableTotp(code: unknown) {
  const session = await currentSession(); if (!session?.mfa) return Response.json({ error: 'forbidden' }, { status: 403, headers: noStore })
  const changed = await transaction(async client => {
    const result = await client.query<{ totp_secret: Buffer | null }>('SELECT totp_secret FROM node_account WHERE user_id=$1 FOR UPDATE', [session.userId])
    const secret = result.rows[0]?.totp_secret
    if (!secret || !verifyTotp(secret, code)) return false
    await client.query('UPDATE node_account SET totp_enabled=false,totp_secret=NULL,credential_revision=credential_revision+1 WHERE user_id=$1', [session.userId])
    await client.query('DELETE FROM node_session WHERE user_id=$1', [session.userId])
    return true
  })
  await revokeSession()
  return new Response(null, { status: changed ? 204 : 400, headers: noStore })
}

export async function sessionContext() {
  const session = await currentSession()
  return session
}

export async function scopeContext(tenantId: string, branchId: string): Promise<ScopeContext | null> {
  return await resolveContext(tenantId, branchId)
}

async function sendRecoveryMail(email: string, token: string) {
  const response = await fetch(process.env.MAIL_API_URL ?? 'http://mailpit:8025/api/v1/send', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ From: { Email: 'access@example.invalid' }, To: [{ Email: email }],
      Subject: 'Recuperar acceso', Text: `Código de recuperación (válido durante 15 minutos): ${token}` }),
    signal: AbortSignal.timeout(3000),
  })
  if (!response.ok) throw new Error('Recovery delivery unavailable')
}
