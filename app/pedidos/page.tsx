import { redirect } from 'next/navigation'
import { Panel } from '@/app/panel'
import { currentUser } from '@/lib/session'
import { History } from './history'

export default async function Page() {
  const user = await currentUser()
  if (!user) redirect('/conta')
  return <Panel user={user}>
    <h1>Meus pedidos</h1>
    <History customer={user.id} />
  </Panel>
}
