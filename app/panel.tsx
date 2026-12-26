import { currentUser } from "@/lib/session";

type Props = { children: React.ReactNode; user?: Awaited<ReturnType<typeof currentUser>> };

export async function Panel({ children, user }: Props) {
  if (user === undefined) user = await currentUser();
  return <main className="panel">
    <nav aria-label="Loja">
      <a href="/">Paredinha Store</a>
      {user?.admin && <><a href="/admin">Estoque</a><a href="/admin/pedidos">Vendas</a></>}
      {user && <a href="/pedidos">Meus pedidos</a>}
      <a href="/conta">Minha conta</a>
    </nav>
    {children}
  </main>;
}
