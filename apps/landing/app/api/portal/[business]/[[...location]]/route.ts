import { readPortal } from '../../../../../modules/public-catalog'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

type Context = { params: Promise<{ business: string; location?: string[] }> }

export async function GET(_: Request, { params }: Context) {
  const { business, location } = await params
  const headers = { 'Cache-Control': 'no-store' }
  if ((location?.length ?? 0) > 1) return Response.json({ status: 'not_found' }, { status: 404, headers })
  try {
    const portal = await readPortal(business, location?.[0])
    return portal ? Response.json(portal, { headers })
      : Response.json({ status: 'not_found' }, { status: 404, headers })
  } catch {
    return Response.json({ status: 'unavailable' }, { status: 503, headers })
  }
}
