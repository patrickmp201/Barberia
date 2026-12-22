import Link from 'next/link'
import { Security } from '../../components/private/Security'
import '../../components/private/workspace.css'

export default function AccessPage() {
  return <div className="private-panel"><main className="workspace">
    <Security accessPage />
    <Link className="return-portal" href="/">Volver al portal</Link>
  </main></div>
}
