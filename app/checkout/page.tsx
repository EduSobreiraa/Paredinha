import { Panel } from '@/app/panel'
import { products } from '@/lib/catalog'
import { pool } from '@/lib/db'
import { currentUser } from '@/lib/session'
import Checkout from './checkout'

export default async function Page() {
  const user = await currentUser()
  return <Panel user={user}>
    <h1>Revisar pedido</h1>
    {!user?.emailVerified ? <>
      <p>{user ? 'Confirme seu email para concluir o pedido.' : 'Entre na sua conta para concluir o pedido.'}</p>
      <a href="/conta">Acessar conta</a>
    </> : <Checkout customer={user.id} products={await products()} address={user.address} city={user.city}
      locations={(await pool.query('select id, name from locations order by name')).rows} />}
  </Panel>
}
