import { cancel, fulfill } from './actions'
import { money } from '../bag'
import { pool } from '@/lib/db'
import { expireOrders } from '@/lib/expiry'

const date = (time: Date) => time.toLocaleString('pt-BR', { timeZone: 'America/Bahia' })
const labels = { pending:'Pendente', cancelled:'Cancelado', expired:'Expirado', confirmed:'Confirmado' }

type Item = { name: string, price: number, qty: number, id: number }
type Order = {
  id: number, email: string, phone: string, name: string,
  created_at: Date, confirmed_at: Date | null, fulfilled_at: Date | null,
  status: keyof typeof labels | 'fulfilled', pickup: number | null, destination: string, items: Item[]
}

function Report({orders}: {orders: Order[]}) {
  const sales = orders.filter(o => o.confirmed_at)
  const products = new Map<number, Item>()
  let units = 0
  for (const sale of sales) {
    for (const item of sale.items) {
      units += item.qty
      const product = products.get(item.id)
      if (product) product.qty += item.qty
      else products.set(item.id, {...item})
    }
  }
  const top = [...products.values()].sort((a,b) => b.qty - a.qty)[0]
  return <section>
    <h2>Vendas</h2>
    <p>Pedidos confirmados · {sales.length}</p>
    <p>Unidades vendidas · {units}</p>
    {top && <p>Mais vendido · {top.name} ({top.qty})</p>}
  </section>
}

type Scope = {customer:string, admin?:false} | {admin:true, from?:string, to?:string}

export async function History(scope: Scope) {
  await expireOrders()
  const { rows } = await pool.query<Order>(`
    SELECT o.*, u.email, u.name, u.phone, coalesce(l.name,o.address) destination,
      (SELECT json_agg(i) FROM (
        SELECT product_id id, name, price, sum(quantity) qty FROM reservations
        WHERE order_id = o.id GROUP BY product_id, name, price ORDER BY product_id
      ) i) items
    FROM orders o JOIN "user" u ON u.id = o.customer LEFT JOIN locations l ON o.pickup = l.id
    WHERE ($1::text IS NULL OR o.customer = $1)
      AND ($2::date IS NULL OR (o.confirmed_at AT TIME ZONE 'America/Bahia')::date >= $2)
      AND ($3::date IS NULL OR (o.confirmed_at AT TIME ZONE 'America/Bahia')::date <= $3)
    ORDER BY coalesce(o.confirmed_at,o.created_at) DESC, o.id DESC`,
    scope.admin ? [null, scope.from || null, scope.to || null] : [scope.customer, null, null])
  return <>
    {scope.admin && <Report orders={rows}/>}
    {!rows.length && <p>Nenhum pedido.</p>}
    {rows.map(o => <article key={o.id}>
      <h2>Pedido #{o.id} · {o.status === 'fulfilled' ? (o.pickup ? 'Retirado' : 'Entregue') : labels[o.status]}</h2>
      {scope.admin && <p>{o.name} · {o.email} · {o.phone}</p>}
      <p>Criado em {date(o.created_at)}</p>
      {o.confirmed_at && <p>Pagamento confirmado em {date(o.confirmed_at)}</p>}
      {o.fulfilled_at && <p>Atendido em {date(o.fulfilled_at)}</p>}
      <p>{o.pickup ? 'Retirada' : 'Entrega'} · {o.destination}</p>
      {o.items.map(i => <p key={i.id}>{i.name} · {i.qty} × {money(i.price)}</p>)}
      <strong>Total {money(o.items.reduce((sum,i) => sum + i.price*i.qty,0))}</strong>
      {o.status === 'pending' && <form action={cancel.bind(null,o.id)}><button>Cancelar pedido</button></form>}
      {scope.admin && o.status === 'confirmed' && <form action={fulfill.bind(null,o.id)}>
        <button>Registrar {o.pickup ? 'retirada' : 'entrega'}</button>
      </form>}
    </article>)}
  </>
}
