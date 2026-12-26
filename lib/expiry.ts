import { pool } from './db'

export async function expireOrders() {
  await release()
}

export async function release(id?: number, owner?: string) {
  await pool.query(`
    WITH released AS (
      UPDATE orders SET status = CASE WHEN created_at <= now() - interval '1 hour' THEN 'expired' ELSE 'cancelled' END
      WHERE status = 'pending' AND (
        ($1::int IS NULL AND created_at <= now() - interval '1 hour')
        OR (id = $1 AND ($2::text IS NULL OR customer = $2)))
      RETURNING id
    ), amounts AS (
      SELECT product_id, location_id, sum(quantity) AS units
      FROM reservations JOIN released ON order_id = released.id GROUP BY product_id, location_id
    ), locked AS (
      SELECT product_id, location_id, units FROM stock JOIN amounts USING (product_id,location_id)
      ORDER BY product_id, location_id FOR UPDATE OF stock
    )
    UPDATE stock s SET quantity = s.quantity + locked.units FROM locked
    WHERE s.product_id = locked.product_id AND s.location_id = locked.location_id
  `, [id, owner])
}
