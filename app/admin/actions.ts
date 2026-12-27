"use server"

import { expireOrders } from "@/lib/expiry"
import { redirect } from "next/navigation"
import { sql } from "drizzle-orm"
import { db } from "@/lib/db"
import { currentUser } from "@/lib/session"

export async function requireAdmin() {
  const user = await currentUser()
  if (!user?.admin) redirect("/")
  return user
}

function field(data: FormData, key: string) {
  const value = data.get(key)
  return typeof value === "string" ? value.trim() : ""
}

export async function saveProduct(id: number | null, data: FormData) {
  await requireAdmin()
  const name = field(data, "name")
  const description = field(data, "description")
  const value = field(data, "price")
  const price = Math.round(Number(value.replace(",", ".")) * 100)
  if (!name || !description || !/^\d{1,8}([.,]\d{1,2})?$/.test(value) || price < 1 || price > 2147483647)
    redirect("/admin?error=produto")
  if (id !== null) {
    await db.execute(sql`UPDATE products SET name=${name}, description=${description}, price=${price} WHERE id=${id}`)
  } else await db.execute(sql`
    WITH added AS (
      INSERT INTO products(name,description,price)
      SELECT ${name}, ${description}, ${price} WHERE EXISTS (SELECT FROM locations)
      RETURNING id
    )
    INSERT INTO stock(product_id,location_id) SELECT added.id,l.id FROM added CROSS JOIN locations l
  `)
  redirect("/admin")
}

function quantity(data: FormData) {
  const value = field(data, "quantity")
  if (!/^\d{1,10}$/.test(value) || Number(value) > 2147483647) redirect("/admin?error=saldo")
  return Number(value)
}

// Consulte depois de bloquear o estoque para incluir reservas que acabaram de ser confirmadas no banco.
function overflow(product: number, location: number, available: number) {
  return sql`
    SELECT 1 FROM reservations r JOIN orders o ON o.id=r.order_id
    WHERE r.product_id=${product} AND r.location_id=${location} AND o.status='pending'
    HAVING ${available}::bigint + coalesce(sum(r.quantity), 0) > 2147483647
  `
}

export async function adjust(product: number, location: number, previous: number, data: FormData) {
  const user = await requireAdmin()
  const amount = quantity(data)
  const reason = field(data, "reason")
  if (!reason || previous === amount) redirect("/admin?error=saldo")
  await expireOrders()
  await db.transaction(async tx => {
    const result = await tx.execute(sql`
      UPDATE stock SET quantity=${amount}
      WHERE product_id=${product} AND location_id=${location} AND quantity=${previous}
    `)
    if (!result.rowCount || (await tx.execute(overflow(product, location, amount))).rowCount)
      redirect("/admin?error=saldo")
    await tx.execute(sql`
      INSERT INTO adjustments(product_id,location_id,administrator,previous,quantity,reason)
      VALUES (${product},${location},${user.id},${previous},${amount},${reason})
    `)
  })
  redirect("/admin")
}

export async function transfer(product: number, origin: number, data: FormData) {
  const user = await requireAdmin()
  const amount = quantity(data)
  const destination = Number(field(data,"destination"))
  if (!amount || !Number.isInteger(destination) || destination < 1 || destination > 2147483647 || destination === origin)
    redirect("/admin?error=saldo")
  await expireOrders()
  const moved = await db.transaction(async tx => {
    const { rows } = await tx.execute<{location_id:number; quantity:number}>(sql`
      SELECT location_id,quantity FROM stock WHERE product_id=${product}
      AND location_id IN (${origin},${destination}) ORDER BY location_id FOR UPDATE
    `)
    const source = rows.find(r => r.location_id === origin)
    const target = rows.find(r => r.location_id === destination)
    if (!source || !target || source.quantity < amount ||
        (await tx.execute(overflow(product, destination, target.quantity + amount))).rowCount)
      return false
    await tx.execute(sql`
      UPDATE stock SET quantity=quantity + CASE WHEN location_id=${origin} THEN -${amount}::integer ELSE ${amount}::integer END
      WHERE product_id=${product} AND location_id IN (${origin},${destination})
    `)
    await tx.execute(sql`
      INSERT INTO transfers(product_id,origin,destination,quantity,administrator)
      VALUES (${product},${origin},${destination},${amount},${user.id})
    `)
    return true
  })
  redirect(moved ? "/admin" : "/admin?error=saldo")
}

export async function archive(id: number) {
  await requireAdmin()
  await db.execute(sql`UPDATE products SET active=false WHERE id=${id}`)
  redirect("/admin")
}

export async function grantAdmin(data: FormData) {
  await requireAdmin()
  const email = field(data, "email").toLowerCase()
  const result = await db.execute(sql`
    UPDATE "user" SET admin=true, "updatedAt"=now()
    WHERE email=${email} AND "emailVerified" AND NOT admin
  `)
  redirect(result.rowCount ? "/admin?granted=1" : "/admin?error=conta")
}
