import type { Product } from '@/lib/catalog'

export const money = (cents: number) => (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

export function total(items: { price: number, qty: number }[]) {
  return items.reduce((sum, item) => sum + item.price * item.qty, 0)
}

export function readBag(products: Product[]) {
  let saved: unknown
  try { saved = JSON.parse(localStorage.getItem('paredinha') || '[]') } catch {}
  return products.map(p => {
    const item = Array.isArray(saved) && saved.find(i => i?.id === p.id || (!i?.id && i?.name === p.name))
    return { ...p, qty: Number.isSafeInteger(item?.qty) && item.qty > 0 ? Number(item.qty) : 0, favorite: item?.favorite === true }
  })
}

export function saveBag(items: ReturnType<typeof readBag>) {
  try {
    localStorage.setItem('paredinha', JSON.stringify(items.map(({ id, name, qty, favorite }) => ({ id, name, qty, favorite }))))
    return true
  } catch { return false }
}
