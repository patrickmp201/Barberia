import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { Security } from '../../components/private/Security'
import '../../components/private/workspace.css'

export const runtime = 'nodejs'

export default async function PanelPage() {
  // The browser asks Identity for verified memberships before any private data is rendered.
  if (!(await cookies()).has('__Host-session')) redirect('/acceso')
  return <div className="private-panel"><main className="workspace"><Security /></main></div>
}
