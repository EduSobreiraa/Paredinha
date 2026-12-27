'use server'

import { currentUser } from '@/lib/session'
import { pool } from '@/lib/db'
import { expireOrders } from '@/lib/expiry'

type Line = { id: number, name: string, qty: number, price: number }

function positive(n: number) {
  return Number.isInteger(n) && n > 0 && n <= 2147483647
}

export async function checkout(customer: string, lines: Line[], data: FormData) {
  const user = await currentUser()
  if (!user?.emailVerified) return 'Entre e confirme seu email.'
  if (user.id !== customer) return 'A conta mudou. Recarregue a página e revise o pedido.'
  if (!Array.isArray(lines) || !lines.length || lines.some(i => !i || !positive(i.id) || !positive(i.qty) || !positive(i.price))
    || new Set(lines.map(i => i.id)).size !== lines.length) return 'Confira sua sacola.'

  const mode = data.get('mode')
  const pickup = mode === 'delivery' ? null : Number(mode)
  const address = String(data.get('address') ?? '').trim()
  if (pickup === null) {
    if (!address || address.length > 300 || String(data.get('city')).trim().toLowerCase() !== 'feira de santana')
      return 'Informe um endereço em Feira de Santana.'
  } else if (!positive(pickup)) return 'Escolha um local de retirada.'

  await expireOrders()
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const allocations = []
    for (const line of lines.sort((a,b) => a.id - b.id)) {
      const { rows: [product] } = await client.query('SELECT name, price FROM products WHERE active AND id = $1 FOR UPDATE', [line.id])
      if (!product || product.name !== line.name || product.price !== line.price) {
        await client.query('ROLLBACK')
        return 'O catálogo mudou. Recarregue e revise a sacola.'
      }
      const { rows } = await client.query(`SELECT location_id, quantity FROM stock
        WHERE product_id = $1 AND ($2::int IS NULL OR location_id = $2)
        ORDER BY location_id FOR UPDATE`, [line.id, pickup])
      let needed = line.qty
      for (const row of rows) {
        const qty = Math.min(needed, row.quantity)
        if (qty) allocations.push({id: line.id, location: row.location_id, name: product.name, price: product.price, qty})
        needed -= qty
        if (!needed) break
      }
      if (needed) {
        await client.query('ROLLBACK')
        return 'Estoque insuficiente para ' + product.name + '.'
      }
    }
    const {rows: [order]} = await client.query('INSERT INTO orders(customer, pickup, address) VALUES ($1,$2,$3) RETURNING id',
      [user.id, pickup, pickup ? null : address + ', Feira de Santana'])
    for (const item of allocations) {
      await client.query('UPDATE stock SET quantity = quantity - $3 WHERE product_id = $1 AND location_id = $2',
        [item.id, item.location, item.qty])
      await client.query('INSERT INTO reservations(order_id, product_id, location_id, name, price, quantity) VALUES ($1,$2,$3,$4,$5,$6)',
        [order.id, item.id, item.location, item.name, item.price, item.qty])
    }
    await client.query('COMMIT')
    return null
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally { client.release() }
}
