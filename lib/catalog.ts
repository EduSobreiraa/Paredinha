import { pool } from './db'

export type Product = { id: number, name: string, price: number, description: string }

export async function products() {
  return (await pool.query<Product>('select id, name, price, description from products where active order by id')).rows
}
