'use client'

import { useEffect, useState } from 'react'
import type { Product } from '@/lib/catalog'
import { money, total, readBag, saveBag } from '../bag'
import { checkout } from './action'

type Props = { customer: string, products: Product[], locations: { id: number, name: string }[], address: string, city: string }

export default function Checkout({ customer, products, locations, address, city }: Props) {
  const [bag, setBag] = useState<ReturnType<typeof readBag>>()
  const [delivery, setDelivery] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { setBag(readBag(products)) }, [products])
  if (!bag) return <p>Carregando…</p>
  const items = bag.filter(i => i.qty)
  if (!items.length) return <p>Sua sacola está vazia. <a href="/">Ver catálogo</a></p>

  return <form onSubmit={async event => {
    event.preventDefault()
    setBusy(true)
    try {
      const result = await checkout(customer, items, new FormData(event.currentTarget))
      if (result) return setError(result)
      saveBag(bag.map(i => ({ ...i, qty: 0 })))
      window.location.replace('/pedidos')
    } catch {
      setError('Falha de conexão. Confira seus pedidos antes de tentar novamente.')
    } finally { setBusy(false) }
  }}>
    <section>
      {items.map(i => <p key={i.id}>{i.name} · {i.qty} × {money(i.price)} = {money(total([i]))}</p>)}
      <strong>Total {money(total(items))}</strong>
    </section>
    <label>Como receber
      <select name="mode" onChange={e => setDelivery(e.target.value === 'delivery')}>
        <option value="delivery">Entrega grátis em Feira de Santana</option>
        {locations.map(loc => <option key={loc.id} value={loc.id}>Retirada · {loc.name}</option>)}
      </select>
    </label>
    {delivery && <>
      <label>Endereço<input name="address" required maxLength={300} defaultValue={address}/></label>
      <label>Cidade<input name="city" required defaultValue={city || 'Feira de Santana'}/></label>
    </>}
    <p>Demonstração sem pagamento ou compra real. A reserva de estoque dura uma hora.</p>
    {error && <p role="alert">{error}</p>}
    <button disabled={busy}>Criar pedido</button>
    <a href="/#catalogo">Voltar ao catálogo</a>
  </form>
}
