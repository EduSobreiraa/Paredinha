import { pool } from './db'

export type Product = { id: number, name: string, price: number, description: string, demo_slot: number | null }

export async function products() {
  return (await pool.query<Product>('select id, name, price, description, demo_slot from products where active order by id')).rows
}
