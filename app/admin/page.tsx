import { sql } from "drizzle-orm"
import { Panel } from "@/app/panel"
import { db } from "@/lib/db"
import { expireOrders } from "@/lib/expiry"
import { adjust, archive, grantAdmin, transfer, requireAdmin, saveProduct } from "./actions"

type Product = { id: number; name: string; description: string; price: number; active: boolean }

function ProductForm({product:p}: {product?:Product}) {
  return (
    <form aria-label={p ? "Editar produto" : "Novo produto"} action={saveProduct.bind(null, p?.id ?? null)}>
      <label>Nome<input name="name" defaultValue={p?.name} required /></label>
      <label>Descrição<input name="description" defaultValue={p?.description} required /></label>
      <label>Preço (R$)<input name="price" defaultValue={p && (p.price / 100).toFixed(2).replace(".", ",")} inputMode="decimal" required /></label>
      <button>{p ? "Salvar" : "Cadastrar"}</button>
    </form>
  )
}

export default async function Admin({searchParams}: {searchParams: Promise<{error?:string; granted?:string}>}) {
  const {error, granted} = await searchParams
  const user = await requireAdmin()
  await expireOrders()
  const { rows: products } = await db.execute<Product>(sql`SELECT * FROM products ORDER BY id DESC`)
  const { rows: balances } = await db.execute<{product_id:number; location_id:number; name:string; quantity:number}>(sql`
    SELECT s.*, l.name FROM stock s JOIN locations l ON l.id=s.location_id ORDER BY l.id
  `)
  const { rows: history } = await db.execute<{id:number; product_id:number; location:string; name:string; previous:number; quantity:number; reason:string; created_at:Date}>(sql`
    SELECT a.*, l.name location, u.name FROM adjustments a
    JOIN locations l ON l.id=a.location_id JOIN "user" u ON u.id=a.administrator
    ORDER BY a.id DESC
  `)
  return <Panel user={user}>
    <h1>Produtos e estoque</h1>
    {error && <p role="alert">{error === "conta" ? "Informe o email de um cliente com conta confirmada." : error === "produto" ? "Confira os dados e o preço do produto." : "Confira o saldo disponível, a quantidade e o local."}</p>}
    {granted === "1" && <p role="status">Acesso concedido.</p>}
    <details>
      <summary>Administradores</summary>
      <p>Esta conta poderá gerenciar produtos, estoque, vendas e conceder acesso a outras contas.</p>
      <form action={grantAdmin}>
        <label>Email confirmado<input type="email" name="email" required /></label>
        <button>Conceder acesso</button>
      </form>
    </details>
    <ProductForm />
    {products.map(p => <article key={p.id} aria-label={p.name}>
      <h2>{p.name}{!p.active && " · Arquivado"}</h2>
      <p>R$ {(p.price / 100).toFixed(2).replace(".", ",")}</p>
      <details><summary>Editar produto</summary><ProductForm product={p} />{p.active && <form action={archive.bind(null,p.id)}><button>Arquivar</button></form>}</details>
      {balances.filter(s => s.product_id === p.id).map(s =>
        <details key={s.location_id}>
          <summary>{s.name} · {s.quantity}</summary>
          <form action={adjust.bind(null, p.id, s.location_id, s.quantity)}>
            <label>Novo saldo<input type="number" min="0" name="quantity" required /></label>
            <label>Motivo<input name="reason" required /></label>
            <button>Ajustar</button>
          </form>
          <form action={transfer.bind(null, p.id, s.location_id)}>
            <label>Transferir unidades<input type="number" min="1" name="quantity" required /></label>
            <label>Destino<select name="destination" required>
              {balances.filter(d => d.product_id === p.id && d.location_id !== s.location_id).map(d =>
                <option key={d.location_id} value={d.location_id}>{d.name}</option>)}
            </select></label>
            <button>Transferir</button>
          </form>
        </details>)}
      <details>
        <summary>Histórico de ajustes</summary>
        {history.filter(a => a.product_id === p.id).map(a =>
          <p key={a.id}>{a.location} · {a.previous} → {a.quantity} · {a.reason} · {a.name} · {a.created_at.toLocaleString("pt-BR", {timeZone: "America/Bahia"})}</p>)}
      </details>
    </article>)}
  </Panel>
}
