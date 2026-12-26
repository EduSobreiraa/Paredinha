import { redirect } from "next/navigation";
import { pool } from "@/lib/db";
import { currentUser } from "@/lib/session";
import { Panel } from "../panel";
import { AuthForm } from "./forms";

type Props = { searchParams: Promise<{ cadastro?: string; recuperar?: string; token?: string; error?: string; acesso?: string }> };

async function grant(form: FormData) {
  "use server";
  if (!(await currentUser())?.admin) redirect("/conta");
  const email = String(form.get("email")).trim().toLowerCase();
  const result = await pool.query(
    'UPDATE "user" SET admin = true, "updatedAt" = now() WHERE email = $1 AND "emailVerified" AND NOT admin',
    [email],
  );
  redirect(result.rowCount ? "/conta?acesso=ok" : "/conta?acesso=erro");
}

export default async function Account({ searchParams }: Props) {
  const user = await currentUser();
  const { cadastro, recuperar, token, error, acesso } = await searchParams;
  return <Panel user={user}>
    <div className="account">
      {error && <p role="alert">Link inválido ou expirado. Solicite outro email.</p>}
      {token || recuperar ? <>
        <h1>Redefinir senha</h1>
        <AuthForm path={token ? "reset-password" : "request-password-reset"} token={token} />
        <a href="/conta">Voltar</a>
      </> : user ? <>
        <h1>{user.name}</h1>
        <p>{user.email}</p>
        {user.emailVerified ? <p role="status">Email confirmado</p> : <>
          <p>Confira seu email e confirme a conta para concluir o checkout.</p>
          <AuthForm path="send-verification-email" email={user.email} />
        </>}
        {user.address && <p>{user.address} · {user.city}</p>}
        <a href="/checkout">Voltar ao checkout</a>
        {user.admin && <section>
          <h2>Administradores</h2>
          <p>Esta conta poderá gerenciar o catálogo, o estoque e os pedidos de todos os Clientes.</p>
          <form action={grant}>
            <label>Email do Cliente<input type="email" name="email" required /></label>
            <button>Conceder acesso administrativo</button>
          </form>
          {acesso === "ok" && <p role="status">Acesso concedido.</p>}
          {acesso === "erro" && <p role="alert">Informe um Cliente com email confirmado e sem acesso administrativo.</p>}
        </section>}
        <AuthForm path="sign-out" />
      </> : cadastro ? <>
        <h1>Criar conta</h1>
        <AuthForm path="sign-up/email" />
        <a href="/conta">Já tenho conta</a>
      </> : <>
        <h1>Minha conta</h1>
        <AuthForm path="sign-in/email" />
        <p><a href="/conta?recuperar=1">Esqueci minha senha</a></p>
        <a href="/conta?cadastro=1">Criar conta</a>
      </>}
    </div>
  </Panel>;
}
