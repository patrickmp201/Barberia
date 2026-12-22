import { notFound } from 'next/navigation'
import { Studio } from '../../../components/studio'
import { readPortal } from '../../../modules/public-catalog'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ business: string; location?: string[] }> }

export default async function PublicSite({ params }: Props) {
  const { business, location } = await params
  if ((location?.length ?? 0) > 1) notFound()
  const portal = await readPortal(business, location?.[0])
  if (!portal) notFound()
  return <Studio portal={portal} />
}
