import { Panel } from '@/app/panel'
import { History } from '@/app/pedidos/history'
import { requireAdmin } from '../actions'

type Period = { from?: string, to?: string }

function valid(value?: string) {
  return !value || (typeof value === 'string' && /^[1-9]\d{3}-\d\d-\d\d$/.test(value)
    && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().startsWith(value))
}

export default async function Page({searchParams}: {searchParams: Promise<Period>}) {
  const user = await requireAdmin()
  const {from, to} = await searchParams
  return <Panel user={user}>
    <h1>Pedidos e vendas</h1>
    <form>
      <p>Data de confirmação do pagamento · Horário da Bahia</p>
      <label>De<input type="date" name="from" defaultValue={from}/></label>
      <label>Até<input type="date" name="to" defaultValue={to}/></label>
      <button>Filtrar vendas</button>
      <a href="/admin/pedidos">Todos os pedidos</a>
    </form>
    {valid(from) && valid(to) && !(from && to && from > to)
      ? <History admin from={from} to={to}/>
      : <p role="alert">Confira o período.</p>}
  </Panel>
}
