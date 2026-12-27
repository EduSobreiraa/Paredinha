'use server'

import { pool } from '@/lib/db'
import { revalidatePath } from 'next/cache'
import { currentUser } from '@/lib/session'
import { release } from '@/lib/expiry'

export async function cancel(id:number) {
  const user = await currentUser()
  if (!user || !Number.isSafeInteger(id)) return
  await release(id, user.admin ? undefined : user.id)
  revalidatePath('/pedidos')
  if (user.admin) revalidatePath('/admin/pedidos')
}

export async function fulfill(id:number) {
  const user = await currentUser()
  if (!user?.admin || !Number.isSafeInteger(id)) return
  await pool.query("UPDATE orders SET status='fulfilled', fulfilled_at=now() WHERE id=$1 AND status='confirmed'", [id])
  revalidatePath('/admin/pedidos')
}
