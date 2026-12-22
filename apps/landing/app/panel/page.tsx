import { redirect } from 'next/navigation'
import { Security } from '../../components/private/Security'
import '../../components/private/workspace.css'

export const runtime = 'nodejs'

export default async function PanelPage() {
  const { currentSession } = await import('../../modules/private-auth')
  if (!(await currentSession())) redirect('/acceso')
  return <div className="private-panel"><main className="workspace"><Security /></main></div>
}
