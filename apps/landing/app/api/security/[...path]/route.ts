import { privateRoute } from '../../../../modules/private-api'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

type Context = { params: Promise<{ path: string[] }> }

export async function GET(request: Request, context: Context) { return privateRoute(request, context.params) }
export async function POST(request: Request, context: Context) { return privateRoute(request, context.params) }
export async function PUT(request: Request, context: Context) { return privateRoute(request, context.params) }
