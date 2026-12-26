import { money } from '../bag'
import { pool } from '@/lib/db'
import { expireOrders } from '@/lib/expiry'

const date = (time: Date) => time.toLocaleString('pt-BR', { timeZone: 'America/Bahia' })
const labels = { pending:'Pendente', cancelled:'Cancelado', expired:'Expirado', confirmed:'Confirmado', fulfilled:'Atendido' }

type Item = { name: string, price: number, qty: number, id: number }
type Order = { id: number, email: string, created_at: Date, status: keyof typeof labels, pickup: number | null, destination: string, items: Item[] }

export async function History({customer}: {customer:string}) {
  await expireOrders()
  const { rows } = await pool.query<Order>(`
    SELECT o.*, u.email, coalesce(l.name,o.address) destination,
      (SELECT json_agg(i) FROM (
        SELECT product_id id, name, price, sum(quantity) qty FROM reservations
        WHERE order_id = o.id GROUP BY product_id, name, price ORDER BY product_id
      ) i) items
    FROM orders o JOIN "user" u ON u.id = o.customer LEFT JOIN locations l ON o.pickup = l.id
    WHERE o.customer = $1 ORDER BY o.id DESC`, [customer])
  return rows.length ? rows.map(o => <article key={o.id}>
    <h2>Pedido #{o.id} · {labels[o.status]}</h2>
    <p>{date(o.created_at)}</p>
    <p>{o.pickup ? 'Retirada' : 'Entrega'} · {o.destination}</p>
    {o.items.map(i => <p key={i.id}>{i.name} · {i.qty} × {money(i.price)}</p>)}
    <strong>Total {money(o.items.reduce((sum,i) => sum + i.price*i.qty,0))}</strong>
  </article>) : <p>Nenhum pedido.</p>
}
